package com.fido.modules.product.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.safety.Cleaner;
import org.jsoup.safety.Safelist;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** The stored HTML dialect shared with the product editor and renderer. */
final class ProductDescriptionHtml {
    private static final Pattern HTML =
            Pattern.compile(
                    "<(?:/?[a-z][a-z0-9:-]*(?=[\\s/>])[^<>]*|!--)", Pattern.CASE_INSENSITIVE);
    private static final Pattern URL_WHITESPACE = Pattern.compile("[\\\\\\s\\p{Cc}\\p{Zs}]");
    private static final Pattern LIST_START = Pattern.compile("-?\\d{1,9}");
    private static final Set<String> BLOCK_TAGS = Set.of("p", "h2", "h3", "h4", "h5");
    private static final Set<String> ALIGNMENTS = Set.of("left", "center", "right", "justify");
    private static final Set<String> INDENTS = Set.of("1", "2", "3", "4");
    private static final Map<String, Set<String>> TEXT_TOKENS =
            Map.of(
                    "data-color", Set.of("forest", "charcoal", "burgundy"),
                    "data-highlight", Set.of("sand", "sage", "rose"),
                    "data-font", Set.of("sans", "serif"));
    private static final List<String> LEGACY_CLASSES =
            List.of(
                    "features",
                    "icons",
                    "icons-end",
                    "feature",
                    "icon-bottom",
                    "boxy-container",
                    "top-section",
                    "material",
                    "product-info-new");
    private static final Cleaner CLEANER = new Cleaner(safelist());

    private ProductDescriptionHtml() {}

    static String forStorage(String value) {
        if (value == null) return null;
        String description = HTML.matcher(value).find() ? cleanHtml(value) : value;
        if (description.getBytes(StandardCharsets.UTF_8).length > 65_535) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "PRODUCT_DESCRIPTION_TOO_LARGE");
        }
        return description;
    }

    private static Safelist safelist() {
        Safelist allowed =
                Safelist.none()
                        .addTags(
                                "div",
                                "section",
                                "p",
                                "h2",
                                "h3",
                                "h4",
                                "h5",
                                "ul",
                                "ol",
                                "li",
                                "strong",
                                "b",
                                "em",
                                "i",
                                "small",
                                "u",
                                "s",
                                "del",
                                "strike",
                                "sup",
                                "sub",
                                "blockquote",
                                "figure",
                                "figcaption",
                                "span",
                                "mark",
                                "code",
                                "pre",
                                "br",
                                "hr",
                                "a",
                                "img")
                        .addAttributes(":all", "class")
                        .addAttributes("a", "href")
                        .addAttributes("img", "src", "alt")
                        .addAttributes("ol", "start");
        for (String tag : BLOCK_TAGS) {
            allowed.addAttributes(tag, "data-align", "data-indent");
        }
        for (String tag : List.of("span", "mark")) {
            allowed.addAttributes(tag, TEXT_TOKENS.keySet().toArray(String[]::new));
        }
        return allowed;
    }

    private static String cleanHtml(String value) {
        Document cleaned = CLEANER.clean(Jsoup.parseBodyFragment(value));
        cleaned.outputSettings().prettyPrint(false);
        for (Element element : cleaned.body().select("*")) {
            if (element.hasAttr("class")) {
                Set<String> classes = element.classNames();
                List<String> allowedClasses =
                        LEGACY_CLASSES.stream().filter(classes::contains).toList();
                if (allowedClasses.isEmpty()) element.removeAttr("class");
                else element.attr("class", String.join(" ", allowedClasses));
            }
            String tag = element.normalName();
            if ("a".equals(tag)) validateUrl(element, "href");
            if ("img".equals(tag)) {
                validateUrl(element, "src");
                if (!element.hasAttr("src")) element.remove();
            }
            if ("ol".equals(tag) && !LIST_START.matcher(element.attr("start")).matches()) {
                element.removeAttr("start");
            }
            if (BLOCK_TAGS.contains(tag)) {
                keepToken(element, "data-align", ALIGNMENTS);
                keepToken(element, "data-indent", INDENTS);
            }
            if ("span".equals(tag) || "mark".equals(tag)) {
                TEXT_TOKENS.forEach((attribute, options) -> keepToken(element, attribute, options));
            }
        }
        return cleaned.body().html();
    }

    private static void keepToken(Element element, String attribute, Set<String> options) {
        if (!options.contains(element.attr(attribute))) element.removeAttr(attribute);
    }

    private static void validateUrl(Element element, String attribute) {
        String url = element.attr(attribute).strip();
        if (allowedUrl(url)) element.attr(attribute, url);
        else element.removeAttr(attribute);
    }

    private static boolean allowedUrl(String url) {
        if (url.isEmpty() || URL_WHITESPACE.matcher(url).find()) return false;
        if (url.startsWith("/")) return !url.startsWith("//");
        if (!url.regionMatches(true, 0, "https://", 0, 8)) return false;
        try {
            URI parsed = URI.create(url);
            return parsed.getRawAuthority() != null
                    && !parsed.getRawAuthority().contains("@")
                    && parsed.getHost() != null;
        } catch (IllegalArgumentException invalidUrl) {
            return false;
        }
    }
}
