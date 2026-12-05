package com.paiso.mapper;

import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.ManualTransaction;
import org.springframework.stereotype.Component;

@Component
public class TransactionMapper {

    public TransactionResponse toResponse(ManualTransaction t) {
        return new TransactionResponse(t.getId(), t.getTitle(), t.getCategory(), t.getPaymentMethod(), t.getDirection(),
                t.getAmount(), t.getOccurredAt(), TransactionResponse.Source.MANUAL, t.getNote(), t.getFixedExpenseId());
    }
}
