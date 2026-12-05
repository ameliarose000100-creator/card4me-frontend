"use strict";

/* =========================================
   CARD4ME TRANSACTION HISTORY
========================================= */

const CARD4ME_API =
    "https://card4me-backend-1.onrender.com";

document.addEventListener(
    "DOMContentLoaded",
    function () {

        if (typeof requireLogin === "function") {

            if (!requireLogin()) {
                return;
            }

        }

        loadTransactions();

    }
);

async function loadTransactions() {

    const message =
        document.getElementById(
            "transactionsLoading"
        );

    const list =
        document.getElementById(
            "transactionsList"
        );

    const user =
        getUser();

    if (!user || !user.id) {

        if (message) {

            message.textContent =
                "Please log in to view your transactions.";

        }

        return;
    }

    if (message) {

        message.textContent =
            "Loading transactions...";

    }

    if (list) {

        list.innerHTML = "";

    }

    try {

        const data =
            await apiRequest(
                `/api/transactions/${encodeURIComponent(user.id)}`
            );

        if (
            !data ||
            !data.success
        ) {

            if (message) {

                message.textContent =
                    data.message ||
                    "Unable to load transactions.";

            }

            return;
        }

        const transactions =
            Array.isArray(
                data.transactions
            )
                ? data.transactions
                : [];

        if (
            transactions.length === 0
        ) {

            if (message) {

                message.textContent = "";

            }

            if (list) {

                list.innerHTML = `
                    <div class="transaction-empty">
                        <strong>No transactions yet</strong>
                        <span>
                            Your CARD4ME wallet activity
                            will appear here.
                        </span>
                    </div>
                `;

            }

            return;
        }

        if (message) {

            message.textContent = "";
            message.style.display = "none";

        }

        transactions.forEach(
            function (
                transaction
            ) {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "transaction-item";

                const type =
                    transaction.type ||
                    "Transaction";

                const amount =
                    Number(
                        transaction.amount
                    );

                const formattedAmount =
                    Number.isFinite(
                        amount
                    )
                        ? "₦" +
                          amount.toLocaleString(
                              "en-NG",
                              {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2
                              }
                          )
                        : "₦0.00";

                const status =
                    transaction.status ||
                    "success";

                let details =
                    transaction.details ||
                    "CARD4ME transaction";

                try {
                    const parsedDetails =
                        typeof details === "string"
                            ? JSON.parse(details)
                            : details;

                    if (
                        parsedDetails &&
                        typeof parsedDetails === "object" &&
                        parsedDetails.type
                    ) {
                        details =
                            parsedDetails.type;
                    }
                } catch (error) {
                    details =
                        String(details);
                }

                const date =
                    transaction.created_at
                        ? new Date(
                              transaction.created_at
                          ).toLocaleString()
                        : "Date unavailable";

                const reference =
                    transaction.reference ||
                    "Reference unavailable";

                const statusClass =
                    String(status).toLowerCase() === "success"
                        ? "transaction-success"
                        : String(status).toLowerCase() === "pending"
                            ? "transaction-pending"
                            : String(status).toLowerCase() === "failed"
                                ? "transaction-failed"
                                : "transaction-pending";

                item.innerHTML = `
                    <div class="transaction-card-top">

                        <div class="transaction-identity">

                            <div class="transaction-icon">
                                ${getTransactionIcon(type)}
                            </div>

                            <div class="transaction-main">

                                <strong>
                                    ${escapeTransactionText(
                                        getTransactionLabel(type)
                                    )}
                                </strong>

                                <span class="transaction-provider">
                                    ${escapeTransactionText(
                                        getTransactionSummary(
                                            type,
                                            details
                                        )
                                    )}
                                </span>

                            </div>

                        </div>

                        <strong class="transaction-amount">
                            ${formattedAmount}
                        </strong>

                    </div>

                    <div class="transaction-card-middle">

                        <div class="transaction-reference">

                            <span>
                                Reference
                            </span>

                            <strong>
                                ${escapeTransactionText(reference)}
                            </strong>

                        </div>

                    </div>

                    <div class="transaction-card-bottom">

                        <span class="transaction-date">
                            ${escapeTransactionText(date)}
                        </span>

                        <span class="${statusClass}">
                            ${escapeTransactionText(status)}
                        </span>

                    </div>

                    ${
                        String(status).toLowerCase() === "pending" &&
                        String(type).toLowerCase().includes("data")
                            ? `
                                <button
                                    type="button"
                                    class="requery-data-button"
                                    data-reference="${escapeTransactionText(reference)}"
                                >
                                    Requery Data
                                </button>
                            `
                            : ""
                    }
                `;

                // Make the transaction card open its receipt.
                item.style.cursor = "pointer";
                item.setAttribute("role", "button");
                item.setAttribute("tabindex", "0");
                item.setAttribute(
                    "aria-label",
                    "View receipt for " + getTransactionLabel(type)
                );

                item.addEventListener("click", function (event) {
                    if (event.target.closest(".requery-data-button")) {
                        return;
                    }

                    showTransactionReceipt(transaction);
                });

                item.addEventListener("keydown", function (event) {
                    if (
                        (event.key === "Enter" || event.key === " ") &&
                        event.target === item
                    ) {
                        event.preventDefault();
                        showTransactionReceipt(transaction);
                    }
                });

                list.appendChild(
                    item
                );

            }
        );

    } catch (error) {

        console.error(
            "Transaction loading error:",
            error
        );

        if (message) {

            message.textContent =
                error.message ||
                "Unable to load transactions.";

        }

    }

}


/* =========================================
   CARD4ME TRANSACTION RECEIPT
========================================= */

function showTransactionReceipt(transaction) {

    if (!transaction || typeof transaction !== "object") {
        return;
    }

    const rawDetails = transaction.details || {};

    let details = {};

    try {
        details = typeof rawDetails === "string"
            ? JSON.parse(rawDetails)
            : rawDetails;
    } catch (error) {
        details = {};
    }

    if (!details || typeof details !== "object") {
        details = {};
    }

    const type = String(transaction.type || "transaction");
    const typeLower = type.toLowerCase();

    const isAirtime = typeLower.includes("airtime");
    const isData = typeLower.includes("data");

    const amount = Number(transaction.amount || 0);

    const formattedAmount = "₦" + (
        Number.isFinite(amount) ? amount : 0
    ).toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    const status = String(transaction.status || "pending")
        .trim()
        .toLowerCase();

    const date = transaction.created_at
        ? new Date(transaction.created_at).toLocaleString()
        : "Date unavailable";

    const receiptRows = [];

    function addRow(label, value) {
        if (
            value !== undefined &&
            value !== null &&
            String(value).trim() !== ""
        ) {
            receiptRows.push(`
                <div class="c4m-receipt-row">
                    <span>${escapeTransactionText(label)}</span>
                    <strong>${escapeTransactionText(value)}</strong>
                </div>
            `);
        }
    }

    addRow("Service", getTransactionLabel(type));

    if (details.network) {
        addRow("Network", String(details.network).toUpperCase());
    }

    if (isAirtime || isData) {
        // Display the exact recipient saved by the backend.
        addRow("Recipient", details.phone);
    }

    if (isData) {
        addRow("Data plan", details.plan_name);
        addRow("Plan code", details.variation_code);
    }

    if (isAirtime && details.airtime_amount !== undefined) {
        addRow("Airtime value", "₦" + Number(
            details.airtime_amount
        ).toLocaleString("en-NG", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }));
    }

    addRow("Transaction ID", transaction.id);
    addRow("Reference", transaction.reference);
    addRow("Date and time", date);
    addRow("Payment method", "CARD4ME Wallet");

    const statusColor = (
        status === "success" ||
        status === "successful" ||
        status === "completed"
    ) ? "#16a34a" : (
        status === "failed" ||
        status === "cancelled" ||
        status === "canceled"
    ) ? "#dc2626" : "#d97706";

    const existing = document.getElementById("card4meReceiptOverlay");

    if (existing) {
        existing.remove();
    }

    const overlay = document.createElement("div");
    overlay.id = "card4meReceiptOverlay";

    overlay.innerHTML = `
        <div class="c4m-receipt-window"
             role="dialog"
             aria-modal="true"
             aria-labelledby="c4mReceiptTitle">

            <div class="c4m-receipt-header">
                <div class="c4m-receipt-logo">C4</div>
                <strong>CARD4ME</strong>
                <button type="button"
                        class="c4m-receipt-close"
                        aria-label="Close receipt">
                    &times;
                </button>
            </div>

            <div class="c4m-receipt-body">

                <div class="c4m-receipt-success">
                    <div class="c4m-receipt-check">✓</div>
                    <h2 id="c4mReceiptTitle">Transaction Receipt</h2>
                    <span style="color:${statusColor}">
                        ${escapeTransactionText(status.toUpperCase())}
                    </span>
                </div>

                <div class="c4m-receipt-amount">
                    <span>Transaction Amount</span>
                    <strong>${formattedAmount}</strong>
                </div>

                <div class="c4m-receipt-details">
                    ${receiptRows.join("")}
                </div>

                <p class="c4m-receipt-thanks">
                    Thank you for choosing CARD4ME.
                    We appreciate your trust.
                </p>

            </div>
        </div>
    `;

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:999999;
        background:rgba(0,0,0,.72);
        display:flex;
        align-items:center;
        justify-content:center;
        padding:16px;
        box-sizing:border-box;
    `;

    const style = document.createElement("style");
    style.id = "card4meReceiptStyles";

    style.textContent = `
        .c4m-receipt-window {
            background:#fff;
            color:#17251e;
            width:100%;
            max-width:480px;
            max-height:90vh;
            overflow-y:auto;
            border-radius:18px;
            box-shadow:0 20px 60px rgba(0,0,0,.3);
            font-family:Arial,sans-serif;
        }

        .c4m-receipt-header {
            display:flex;
            align-items:center;
            gap:10px;
            padding:20px;
            border-bottom:1px solid #e5e7eb;
            font-size:18px;
        }

        .c4m-receipt-logo {
            background:#123d2a;
            color:#e7c46a;
            width:38px;
            height:38px;
            border-radius:10px;
            display:grid;
            place-items:center;
            font-weight:bold;
        }

        .c4m-receipt-close {
            margin-left:auto;
            border:0;
            background:#f1f3f2;
            border-radius:50%;
            width:36px;
            height:36px;
            font-size:25px;
            cursor:pointer;
        }

        .c4m-receipt-body {
            padding:22px;
        }

        .c4m-receipt-success {
            text-align:center;
        }

        .c4m-receipt-check {
            width:48px;
            height:48px;
            border-radius:50%;
            background:#e8f5ec;
            color:#168044;
            display:grid;
            place-items:center;
            font-size:27px;
            margin:0 auto 12px;
        }

        .c4m-receipt-success h2 {
            font-size:21px;
            margin:8px 0;
        }

        .c4m-receipt-success span {
            font-weight:bold;
            font-size:13px;
        }

        .c4m-receipt-amount {
            text-align:center;
            padding:22px 10px;
            margin:18px 0;
            background:#f5f7f5;
            border-radius:12px;
        }

        .c4m-receipt-amount span {
            display:block;
            color:#647067;
            font-size:13px;
            margin-bottom:7px;
        }

        .c4m-receipt-amount strong {
            font-size:29px;
            color:#123d2a;
        }

        .c4m-receipt-row {
            display:flex;
            justify-content:space-between;
            align-items:flex-start;
            gap:15px;
            padding:13px 0;
            border-bottom:1px solid #edf0ed;
            font-size:13px;
        }

        .c4m-receipt-row span {
            color:#68736b;
            flex:0 0 40%;
        }

        .c4m-receipt-row strong {
            text-align:right;
            overflow-wrap:anywhere;
            color:#1b2920;
        }

        .c4m-receipt-thanks {
            text-align:center;
            color:#68736b;
            font-size:13px;
            line-height:1.6;
            margin:22px 0 5px;
        }

        @media(max-width:480px) {
            .c4m-receipt-body {
                padding:17px;
            }
        }
    `;

    if (!document.getElementById("card4meReceiptStyles")) {
        document.head.appendChild(style);
    }

    document.body.appendChild(overlay);

    function closeReceipt() {
        overlay.remove();
        document.removeEventListener("keydown", handleEscape);
    }

    function handleEscape(event) {
        if (event.key === "Escape") {
            closeReceipt();
        }
    }

    overlay.querySelector(".c4m-receipt-close")
        .addEventListener("click", closeReceipt);

    overlay.addEventListener("click", function(event) {
        if (event.target === overlay) {
            closeReceipt();
        }
    });

    document.addEventListener("keydown", handleEscape);
}


/* =========================================
   TRANSACTION ICON
========================================= */

function getTransactionIcon(
    type
) {

    const value =
        String(type || "")
            .toLowerCase();

    if (
        value.includes(
            "deposit"
        ) ||
        value.includes(
            "fund"
        ) ||
        value.includes(
            "wallet"
        )
    ) {
        return "💰";
    }

    if (
        value.includes(
            "airtime"
        )
    ) {
        return "📱";
    }

    if (
        value.includes(
            "data"
        )
    ) {
        return "📶";
    }

    return "💳";
}

/* =========================================
   CUSTOMER-FRIENDLY TRANSACTION DETAILS
========================================= */

function getTransactionSummary(
    type,
    rawDetails
) {

    let details = {};

    try {
        details =
            typeof rawDetails === "string"
                ? JSON.parse(rawDetails)
                : (rawDetails || {});
    } catch (error) {
        details = {};
    }

    const value =
        String(type || "").toLowerCase();

    if (value.includes("airtime")) {

        const network =
            String(
                details.network || ""
            ).toUpperCase();

        const phone =
            String(
                details.phone || ""
            );

        const maskedPhone =
            phone.length >= 7
                ? `${phone.slice(0, 4)}••••${phone.slice(-3)}`
                : phone;

        return network && maskedPhone
            ? `${network} • ${maskedPhone}`
            : network || "Airtime purchase";
    }

    if (value.includes("data")) {

        const network =
            String(
                details.network || ""
            ).toUpperCase();

        const plan =
            details.plan_name ||
            details.name ||
            "";

        if (network && plan) {
            return `${network} • ${plan}`;
        }

        if (plan) {
            return String(plan);
        }

        return network
            ? `${network} data`
            : "Data purchase";
    }

    if (
        value.includes("deposit") ||
        value.includes("fund") ||
        value.includes("wallet")
    ) {

        return "Flutterwave Virtual Account";
    }

    return "CARD4ME transaction";
}

function getTransactionLabel(
    type
) {

    const value =
        String(type || "").toLowerCase();

    if (value.includes("airtime")) {
        return "Airtime Purchase";
    }

    if (value.includes("data")) {
        return "Data Purchase";
    }

    if (
        value.includes("deposit") ||
        value.includes("fund") ||
        value.includes("wallet")
    ) {
        return "Wallet Funding";
    }

    return "Transaction";
}

/* =========================================
   SAFE TEXT
========================================= */

function escapeTransactionText(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}
document.addEventListener("click", async function (event) {

    const button =
        event.target.closest(
            ".requery-data-button"
        );

    if (!button) {
        return;
    }

    const reference =
        button.dataset.reference;

    if (!reference) {
        return;
    }

    const originalText =
        button.textContent;

    button.disabled = true;
    button.textContent = "Checking...";

    try {

        const result =
            await requeryPendingData(
                reference
            );

        alert(
            result?.message ||
            "Requery completed."
        );

        await loadTransactions();

    } catch (error) {

        console.error(
            "DATA REQUERY ERROR:",
            error
        );

        alert(
            error?.message ||
            "Unable to requery data purchase."
        );

        button.disabled = false;
        button.textContent = originalText;

    }

});
