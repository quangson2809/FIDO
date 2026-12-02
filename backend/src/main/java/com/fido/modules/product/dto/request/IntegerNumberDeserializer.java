package com.fido.modules.product.dto.request;

import tools.jackson.core.JacksonException;
import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/** Chỉ nhận token số nguyên trong JSON. */
public final class IntegerNumberDeserializer extends ValueDeserializer<Long> {
    @Override
    public Long deserialize(JsonParser parser, DeserializationContext context)
            throws JacksonException {
        if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT) {
            return (Long)
                    context.handleUnexpectedToken(
                            context.constructType(Long.class),
                            parser.currentToken(),
                            parser,
                            "Giá trị phải là số nguyên");
        }
        return parser.getLongValue();
    }
}
