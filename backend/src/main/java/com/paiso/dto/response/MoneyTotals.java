package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.TransactionDirection;

import java.math.BigDecimal;
import java.util.List;

/** Money out (spent) and money in (received) over a set of transactions. */
public record MoneyTotals(
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal spent,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal received) {

    public static MoneyTotals of(List<TransactionResponse> transactions) {
        BigDecimal spent = BigDecimal.ZERO.setScale(2);
        BigDecimal received = BigDecimal.ZERO.setScale(2);
        for (TransactionResponse t : transactions) {
            if (t.direction() == TransactionDirection.DEBIT) {
                spent = spent.add(t.amount());
            } else {
                received = received.add(t.amount());
            }
        }
        return new MoneyTotals(spent, received);
    }
}
