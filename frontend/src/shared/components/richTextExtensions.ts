import { Extension, Mark, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import {
  richTextAlignments,
  richTextBlockTypes,
  richTextFormats,
  richTextIndents,
  safeRichTextUrl,
} from '../utils/richTextHtml';

const legacyBlocks = {
  legacyDiv: 'div',
  legacySection: 'section',
  legacyFigure: 'figure',
  legacyCaption: 'figcaption',
} as const;

const presentation = Extension.create({
  name: 'richTextPresentation',
  addGlobalAttributes() {
    return [
      {
        types: [...richTextBlockTypes],
        attributes: {
          alignment: {
            default: null,
            parseHTML: (element) => {
              const value = element.getAttribute('data-align');
              return value && Object.hasOwn(richTextAlignments, value) ? value : null;
            },
            renderHTML: ({ alignment }) => (alignment ? { 'data-align': alignment } : {}),
          },
          indent: {
            default: null,
            parseHTML: (element) => {
              const value = element.getAttribute('data-indent');
              return richTextIndents.some((indent) => indent === value) ? value : null;
            },
            renderHTML: ({ indent }) => (indent ? { 'data-indent': indent } : {}),
          },
        },
      },
      {
        types: [
          ...Object.keys(legacyBlocks),
          ...richTextBlockTypes,
          'bulletList',
          'orderedList',
          'listItem',
          'blockquote',
          'legacySpan',
          'legacyImage',
          'legacySmall',
        ],
        attributes: {
          class: { default: null },
        },
      },
    ];
  },
});

const legacyImage = Node.create({
  name: 'legacyImage',
  inline: true,
  group: 'inline',
  atom: true,
  addAttributes: () => ({
    src: { default: null },
    alt: { default: null },
  }),
  parseHTML: () => [{ tag: 'img[src]' }],
  renderHTML: ({ HTMLAttributes }) => ['img', HTMLAttributes],
});

export const richTextExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4, 5] },
    // A synthetic trailing paragraph would mark a legacy block as changed on undo.
    trailingNode: false,
    link: {
      autolink: false,
      linkOnPaste: false,
      openOnClick: false,
      isAllowedUri: (value) => Boolean(safeRichTextUrl(value)),
      HTMLAttributes: { target: null, rel: null, class: null },
    },
  }),
  Superscript,
  Subscript,
  presentation,
  legacyImage,
  ...Object.entries(legacyBlocks).map(([name, tag]) =>
    Node.create({
      name,
      group: 'block',
      content: 'block+',
      parseHTML: () => [{ tag }],
      renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
    }),
  ),
  Mark.create({
    name: 'legacySpan',
    parseHTML: () => [{ tag: 'span[class]', consuming: false }],
    renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
  }),
  Mark.create({
    name: 'legacySmall',
    parseHTML: () => [{ tag: 'small' }],
    renderHTML: ({ HTMLAttributes }) => ['small', HTMLAttributes, 0],
  }),
  ...Object.entries(richTextFormats).map(([name, choices]) => {
    const attribute = `data-${name}`;
    return Mark.create({
      name,
      addAttributes: () => ({
        value: {
          default: name === 'highlight' ? 'sand' : null,
          parseHTML: (element) => {
            const value = element.getAttribute(attribute);
            if (value && Object.hasOwn(choices, value)) return value;
            return name === 'highlight' && element.localName === 'mark' ? 'sand' : null;
          },
          renderHTML: ({ value }) => (value ? { [attribute]: value } : {}),
        },
      }),
      parseHTML: () => [
        { tag: `span[${attribute}]`, consuming: false },
        ...(name === 'highlight' ? [{ tag: 'mark', consuming: false }] : []),
      ],
      renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
    });
  }),
];
