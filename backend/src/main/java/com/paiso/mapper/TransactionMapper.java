package com.paiso.mapper;

import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.ManualTransaction;
import com.paiso.entity.enums.TransactionSource;
import org.springframework.stereotype.Component;

@Component
public class TransactionMapper {

    public TransactionResponse toResponse(ManualTransaction t) {
        return new TransactionResponse(t.getId(), t.getTitle(), t.getCategory(), t.getPaymentMethod(), t.getDirection(),
                t.getAmount(), t.getOccurredAt(),
                t.getSource() == TransactionSource.SMS ? TransactionResponse.Source.SMS : TransactionResponse.Source.MANUAL,
                t.getNote(), t.getFixedExpenseId(), t.getReviewStatus(), t.getBank(), t.getAccountLast4());
    }
}
