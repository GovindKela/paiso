package com.paiso.service;

import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.UUID;

import static com.paiso.entity.enums.PaymentMethod.BANK_TRANSFER;
import static com.paiso.entity.enums.PaymentMethod.CARD;
import static com.paiso.entity.enums.PaymentMethod.CASH;
import static com.paiso.entity.enums.PaymentMethod.UPI;

/**
 * Sample transactions for screens to render before real data input exists.
 * Deterministic: the same user and day always produce the same transactions, so Home and Activity
 * agree and numbers don't jump between reloads.
 * shortcut: replace with a transactions table + repository query once data input is decided.
 */
@Component
public class DummyTransactionGenerator {

    private record Template(String title, TransactionCategory category, List<PaymentMethod> methods, int minRupees, int maxRupees) {
    }

    private static final List<Template> DAILY_SPENDING = List.of(
            new Template("Chai Point", TransactionCategory.FOOD, List.of(UPI, CASH), 30, 90),
            new Template("Swiggy", TransactionCategory.FOOD, List.of(UPI, CARD), 180, 650),
            new Template("Zomato", TransactionCategory.FOOD, List.of(UPI, CARD), 200, 700),
            new Template("Fresh vegetables", TransactionCategory.GROCERIES, List.of(CASH, UPI), 60, 300),
            new Template("BigBasket", TransactionCategory.GROCERIES, List.of(UPI, CARD), 400, 1500),
            new Template("Metro card recharge", TransactionCategory.TRAVEL, List.of(UPI, CARD), 100, 500),
            new Template("Uber", TransactionCategory.TRAVEL, List.of(UPI, CARD), 120, 600),
            new Template("Petrol", TransactionCategory.TRAVEL, List.of(CARD, UPI), 300, 1200),
            new Template("Amazon", TransactionCategory.SHOPPING, List.of(CARD, UPI), 250, 2000),
            new Template("Myntra", TransactionCategory.SHOPPING, List.of(CARD, UPI), 400, 1500),
            new Template("BookMyShow", TransactionCategory.ENTERTAINMENT, List.of(UPI, CARD), 250, 900),
            new Template("Apollo Pharmacy", TransactionCategory.HEALTH, List.of(UPI, CASH), 90, 1200),
            new Template("Mobile recharge", TransactionCategory.BILLS, List.of(UPI), 199, 699),
            new Template("Sent to Rahul", TransactionCategory.TRANSFER, List.of(UPI), 200, 1000),
            new Template("Stationery", TransactionCategory.OTHER, List.of(CASH, UPI), 40, 400));

    private static final LocalTime DAY_START = LocalTime.of(7, 0);
    private static final int ACTIVE_MINUTES = 15 * 60; // 07:00 - 22:00

    /** Transactions on {@code day} in {@code zone}, newest first, excluding anything after {@code now}. */
    public List<TransactionResponse> forDay(UUID userId, LocalDate day, ZoneId zone, Instant now) {
        Random random = new Random(Objects.hash(userId, day));
        List<TransactionResponse> result = new ArrayList<>();

        // 1-3 a day, about 29k a month: realistic against the 45k dummy salary.
        int count = 1 + random.nextInt(3);
        for (int i = 0; i < count; i++) {
            Template t = DAILY_SPENDING.get(random.nextInt(DAILY_SPENDING.size()));
            PaymentMethod method = t.methods().get(random.nextInt(t.methods().size()));
            LocalTime time = DAY_START.plusMinutes(random.nextInt(ACTIVE_MINUTES));
            result.add(txn(userId, day, i, t.title(), t.category(), method, TransactionDirection.DEBIT,
                    amount(random, t.minRupees(), t.maxRupees()), day.atTime(time).atZone(zone).toInstant()));
        }

        if (day.getDayOfMonth() == 1) {
            result.add(txn(userId, day, 100, "Salary", TransactionCategory.SALARY, BANK_TRANSFER,
                    TransactionDirection.CREDIT, new BigDecimal("45000.00"), day.atTime(9, 0).atZone(zone).toInstant()));
        }
        if (day.getDayOfMonth() == 5) {
            result.add(txn(userId, day, 101, "Electricity bill", TransactionCategory.BILLS, UPI,
                    TransactionDirection.DEBIT, amount(random, 900, 2400), day.atTime(10, 30).atZone(zone).toInstant()));
        }
        if (random.nextInt(8) == 0) {
            result.add(txn(userId, day, 102, "Refund from Amazon", TransactionCategory.REFUND, BANK_TRANSFER,
                    TransactionDirection.CREDIT, amount(random, 200, 1500), day.atTime(13, 15).atZone(zone).toInstant()));
        }

        return result.stream()
                .filter(t -> !t.occurredAt().isAfter(now))
                .sorted(Comparator.comparing(TransactionResponse::occurredAt).reversed())
                .toList();
    }

    private static BigDecimal amount(Random random, int minRupees, int maxRupees) {
        long rupees = minRupees + random.nextInt(maxRupees - minRupees + 1);
        long paise = random.nextBoolean() ? 0 : 50;
        return BigDecimal.valueOf(rupees * 100 + paise, 2);
    }

    private static TransactionResponse txn(UUID userId, LocalDate day, int index, String title, TransactionCategory category,
                                           PaymentMethod method, TransactionDirection direction, BigDecimal amount, Instant at) {
        UUID id = UUID.nameUUIDFromBytes((userId + "|" + day + "|" + index).getBytes(StandardCharsets.UTF_8));
        return new TransactionResponse(id, title, category, method, direction, amount, at);
    }
}
