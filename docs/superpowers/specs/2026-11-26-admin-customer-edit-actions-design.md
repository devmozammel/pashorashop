# Admin Customer Edit & Quick Actions Design Spec

**Date:** 2026-11-26  
**Status:** Approved  

## 1. Context & Motivation
In day-to-day e-commerce operations in Bangladesh, admins frequently need to:
1. Correct typos in customer names, phone numbers, or delivery addresses after confirming orders over phone/chat.
2. Quickly call the customer with a single tap on the phone number.
3. Send a WhatsApp message to the customer (for confirmation, address verification, or delivery updates) with 1 click.
4. Copy complete customer details (Name, Phone, Address, Order #) to paste into courier portals (Steadfast, RedX, Pathao) or internal spreadsheets.

Currently, `app/admin/orders/[id]/page.js` displays customer information as read-only, has no direct click-to-call or WhatsApp button on the details page, and has no 1-click copy feature. In addition, the PATCH route in `app/api/admin/orders/[id]/route.js` only accepts status/note/courier fields, ignoring customer info updates.

## 2. Goals & Non-Goals
### Goals:
- **Order Customer Edit:** Allow admins to edit `customerName`, `phone`, `address`, `city`, and `deliveryArea` directly from `/admin/orders/[id]`.
- **Backend API Support:** Extend `PATCH /api/admin/orders/[id]` to validate and persist customer contact & delivery fields.
- **Click-to-Call:** Make phone numbers clickable with `tel:${phone}` across both order details and order list views.
- **WhatsApp Integration:** Dedicated 1-click WhatsApp button with pre-filled friendly Bengali greeting and order reference.
- **1-Click Copy:** Add a "Copy Details" button that formats customer info cleanly into the clipboard and displays a success toast.
- **User Management Enhancements:** Ensure user name and phone can be edited easily in `/admin/users`.

### Non-Goals:
- Modifying order items or pricing (already handled separately or in invoice).
- Replacing courier booking APIs (Steadfast integration already works seamlessly).

## 3. UI/UX Design

### Order Details Page (`/admin/orders/[id]`):
- **Customer Info Card:**
  - Phone displayed with click-to-call link (`tel:${order.phone}`).
  - WhatsApp icon button next to phone opening `https://wa.me/${cleanPhone}?text=...`.
  - "Copy Details" button (with `Copy` icon) copying formatted customer info.
  - "Edit Info" button opening a clean modal dialog to edit:
    - Customer Name
    - Phone Number
    - Full Delivery Address
    - City / District
    - Delivery Area (`INSIDE_DHAKA` / `OUTSIDE_DHAKA`)
- **Feedback:** Toast messages for copy success and update success.

### Orders List Page (`/admin/orders`):
- Clickable phone number (`tel:...`) alongside existing WhatsApp icon.
- Quick "Copy" icon button next to customer contact to easily copy details for any row.

## 4. API & Data Contract
`PATCH /api/admin/orders/[id]`
Request Body:
```json
{
  "customerName": "Rahim Ahmed",
  "phone": "01700000000",
  "address": "House 12, Road 4, Sector 3, Uttara",
  "city": "Dhaka",
  "deliveryArea": "INSIDE_DHAKA"
}
```
Response:
```json
{
  "ok": true,
  "data": { ...updatedOrder }
}
```
Audit log entry is created with action `UPDATE_CUSTOMER_INFO`.
