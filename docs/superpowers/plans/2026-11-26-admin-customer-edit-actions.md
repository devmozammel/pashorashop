# Admin Customer Edit & Quick Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable admins to edit customer info in orders, use 1-click call and WhatsApp, and 1-click copy customer details formatted for courier booking and notes.

**Architecture:** Extend Next.js API route `PATCH /api/admin/orders/[id]` to support customer fields (`customerName`, `phone`, `address`, `city`, `deliveryArea`), and enhance `/admin/orders/[id]` and `/admin/orders` React client components with click-to-call, WhatsApp messaging link, clipboard copying, and an edit modal.

**Tech Stack:** Next.js (App Router), React, Prisma ORM, Tailwind CSS, Lucide icons, Sonner toast notifications.

**Spec:** `docs/superpowers/specs/2026-11-26-admin-customer-edit-actions-design.md`

## Global Constraints
- Do not break existing order processing, history tracking, or Steadfast courier integration.
- Ensure all phone numbers are cleaned using standard Bangladeshi dialing prefixes (handling `01...`, `+8801...`, `8801...`).
- Preserve responsive layout across desktop and mobile screens.

## Review Focus
1. Phone numbers with spaces or dashes: `formatCleanPhone` must strip all non-digit characters before constructing WhatsApp and `tel:` URLs.
2. Missing or partial address/city: copying and editing should gracefully handle null or undefined city/area without crashing or outputting "undefined".
3. Updating customer info in order details should immediately reflect in the state without requiring a full page reload.
4. Clipboard API permission handling: provide graceful fallback or clear toast message if clipboard write fails in insecure contexts.
5. In the backend PATCH route, validating that required fields (`customerName`, `phone`, `address`) are not empty strings when updating.

---

### Task 1: Extend Order PATCH API Route to Support Customer Details

**Files:**
- Modify: `web/app/api/admin/orders/[id]/route.js`

**Interfaces:**
- Consumes: `req.json()` containing `{ customerName, phone, address, city, deliveryArea }`
- Produces: Updated Order object with updated customer details and an audit log entry

- [ ] **Step 1: Inspect and update PATCH handler in `route.js`**
Allow `customerName`, `phone`, `address`, `city`, `deliveryArea` in `PATCH /api/admin/orders/[id]`.
Validate that `phone` and `customerName` are not sent as empty strings if provided.

- [ ] **Step 2: Add audit logging and order history note for customer info update**
If customer details are updated, create an audit log and record in history if appropriate.

- [ ] **Step 3: Verify the API endpoint handles customer updates**
Test the endpoint using an API test or node script to verify fields update accurately in Prisma.

---

### Task 2: Implement Click-to-Call, WhatsApp Button, Copy Details, and Edit Modal in Order Details (`/admin/orders/[id]`)

**Files:**
- Modify: `web/app/admin/orders/[id]/page.js`

**Interfaces:**
- Consumes: Order details (`order.customerName`, `order.phone`, `order.address`, `order.city`, `order.deliveryArea`)
- Produces: UI components for:
  - Click-to-call (`tel:${order.phone}`)
  - WhatsApp button (`https://wa.me/${cleanPhone}?text=...`)
  - Copy details button with clipboard copy and toast
  - Edit Modal allowing admins to edit name, phone, address, city, and delivery area, saving via `PATCH /api/admin/orders/[id]`

- [ ] **Step 1: Add helper functions for phone formatting and clipboard copying**
Add `formatCleanPhone` and `copyCustomerDetails` to `OrderDetailsPage`.
Formatted text for copy:
```text
নাম: {order.customerName}
ফোন: {order.phone}
ঠিকানা: {order.address}{order.city ? `, ${order.city}` : ''}
অর্ডার: #{order.orderNumber}
মোট বিল: ৳{order.total} ({order.paymentMethod})
```

- [ ] **Step 2: Build the Edit Customer Info Modal**
Add an edit modal with input fields for:
- Customer Name
- Phone Number
- Delivery Address
- City
- Delivery Area (dropdown: Inside Dhaka, Outside Dhaka)
Include loading state, form validation, error handling, and toast feedback.

- [ ] **Step 3: Update Customer Info & Shipping Address cards**
Render the Click-to-Call link, WhatsApp button, Copy Details button, and Edit button with modern icons (`Phone`, `MessageCircle`, `Copy`, `Edit3`).

- [ ] **Step 4: Verify UI functionality**
Test in browser or build check to verify buttons, copying, modal opening, saving, and toast notifications.

---

### Task 3: Enhance Orders List Page (`/admin/orders`) with Click-to-Call and Copy Details

**Files:**
- Modify: `web/app/admin/orders/page.js`

**Interfaces:**
- Consumes: `order.customerName`, `order.phone`, `order.address`, `order.orderNumber`
- Produces: Click-to-call link on phone text, Copy Details icon button alongside WhatsApp button.

- [ ] **Step 1: Add Copy Details button to the table row**
In the Customer column of the orders table, add a quick copy icon button (`Copy`) with a tooltip.
When clicked, copy the customer's name, phone, address, and order number directly.

- [ ] **Step 2: Ensure phone number is an active `tel:` link**
Wrap the phone text in `<a href="tel:${order.phone}">` with appropriate hover styling so it can be dialed directly on mobile or click-to-dial systems.

- [ ] **Step 3: Verification and Build Check**
Run Next.js build / lint / check to verify that all components compile with zero syntax errors.
