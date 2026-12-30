# Payments API Developer Guide

## Authentication

All API requests require a Bearer token sent in the `Authorization` header. Never embed live secret keys inside frontend bundles.

```ts
const res = await fetch("https://api.example.com/v2/charges", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.PAYMENTS_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ amount: 4900, currency: "USD" }),
});
```

## Rate Limits and Retry Policy

The API enforces 120 requests per minute per workspace. When you receive HTTP `429 Too Many Requests`, inspect the `Retry-After` header and apply exponential backoff with jitter before retrying.

## سياسة الاسترداد والفواتير (Arabic Billing Policy)

يمكن للعملاء طلب استرداد كامل المبلغ خلال 14 يوماً من تاريخ إصدار الفاتورة إذا لم يتم استخدام رصيد الاستهلاك. تتم معالجة طلبات الاسترداد تلقائياً عبر بوابة الدفع خلال 3 إلى 5 أيام عمل.
