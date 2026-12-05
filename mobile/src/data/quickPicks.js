// One-tap presets that fill title, category and payment method. They mirror the sample data
// (DummyTransactionGenerator) so manual entries look like the rest of the list.
export const QUICK_PICKS = {
  DEBIT: [
    { title: 'Chai Point', category: 'FOOD', paymentMethod: 'UPI' },
    { title: 'Swiggy', category: 'FOOD', paymentMethod: 'UPI' },
    { title: 'Zomato', category: 'FOOD', paymentMethod: 'UPI' },
    { title: 'Fresh vegetables', category: 'GROCERIES', paymentMethod: 'CASH' },
    { title: 'BigBasket', category: 'GROCERIES', paymentMethod: 'UPI' },
    { title: 'Metro card recharge', category: 'TRAVEL', paymentMethod: 'UPI' },
    { title: 'Uber', category: 'TRAVEL', paymentMethod: 'UPI' },
    { title: 'Petrol', category: 'TRAVEL', paymentMethod: 'CARD' },
    { title: 'Amazon', category: 'SHOPPING', paymentMethod: 'CARD' },
    { title: 'Myntra', category: 'SHOPPING', paymentMethod: 'CARD' },
    { title: 'Electricity bill', category: 'BILLS', paymentMethod: 'UPI' },
    { title: 'Mobile recharge', category: 'BILLS', paymentMethod: 'UPI' },
    { title: 'BookMyShow', category: 'ENTERTAINMENT', paymentMethod: 'UPI' },
    { title: 'Apollo Pharmacy', category: 'HEALTH', paymentMethod: 'UPI' },
    { title: 'Sent to a friend', category: 'TRANSFER', paymentMethod: 'UPI' },
    { title: 'Stationery', category: 'OTHER', paymentMethod: 'CASH' },
  ],
  CREDIT: [
    { title: 'Salary', category: 'SALARY', paymentMethod: 'BANK_TRANSFER' },
    { title: 'Pocket money', category: 'POCKET_MONEY', paymentMethod: 'CASH' },
    { title: 'Birthday gift', category: 'GIFT', paymentMethod: 'UPI' },
    { title: 'Refund from Amazon', category: 'REFUND', paymentMethod: 'BANK_TRANSFER' },
    { title: 'Received from a friend', category: 'TRANSFER', paymentMethod: 'UPI' },
  ],
}

export const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
]
