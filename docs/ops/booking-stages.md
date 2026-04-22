# Booking Stages

Reference document for the booking lifecycle. A booking record is created in Twenty CRM once a lead moves to Won (deposit received). This is separate from the lead record.

---

## Stages

### Reserved

**Definition:** The itinerary has been agreed verbally or in writing, but the deposit has not yet been received.

**Trigger:** Lead says "yes, book it" — before deposit clears.

**Next action:** Send deposit invoice immediately. If deposit is not received within 48 hours, follow up.

---

### Deposit Paid

**Definition:** 25% deposit has been received and confirmed in your bank account.

**Trigger:** Deposit lands in the business account.

**Next action:** Book with the supplier (cruise operator or tour company) within 24 hours.

---

### Supplier Confirmed

**Definition:** The cruise operator or tour company has confirmed availability and accepted the booking.

**Trigger:** Supplier sends a booking confirmation (email, reference number, or voucher).

**Next action:** Send the guest a confirmation email with: booking reference, itinerary PDF, cancellation policy, and what to expect.

---

### Pre-Trip Sent

**Definition:** The pre-trip logistics email has been sent to the guest.

**Trigger:** 3 days before the trip start date.

**Next action:** Check in with the supplier on the morning of the trip to confirm pickup arrangements.

---

### Trip Active

**Definition:** The travel dates are currently in progress.

**Trigger:** The trip start date has been reached and the supplier confirmed pickup.

**Next action:** Update to Completed the day after the trip end date.

---

### Completed

**Definition:** The trip has finished. The guest is home.

**Trigger:** Trip end date passes.

**Next action:** Send thank-you email and, on day 3, request a review. See [sop-post-trip.md](./sop-post-trip.md).

---

### Canceled

**Definition:** The booking was canceled by the guest or the supplier.

**Trigger:** Cancellation request received.

**Next action:** Apply cancellation policy (tiered: 100% refund > 30 days, 50% refund 15-30 days, no refund < 15 days). Notify supplier. Process refund if applicable.

---

## Quick Reference

| Stage | Meaning | Next action |
|-------|---------|-------------|
| Reserved | Verbally agreed, awaiting deposit | Send deposit invoice |
| Deposit Paid | Deposit received | Book with supplier |
| Supplier Confirmed | Supplier confirmed booking | Send guest confirmation email |
| Pre-Trip Sent | Logistics email sent | Confirm pickup on trip morning |
| Trip Active | Travel in progress | Update to Completed after trip |
| Completed | Trip finished | Post-trip follow-up + review request |
| Canceled | Booking canceled | Apply policy, process refund |
