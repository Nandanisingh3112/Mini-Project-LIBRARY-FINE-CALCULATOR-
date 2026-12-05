const initialBooks = [
    { id: "B101", name: "C++ Programming", author: "E. Balagurusamy", total: 5 },
    { id: "B102", name: "Let Us C", author: "Yashavant Kanetkar", total: 4 },
    { id: "B103", name: "Data Structures", author: "Seymour Lipschutz", total: 3 },
    { id: "B104", name: "Java Programming", author: "Herbert Schildt", total: 4 },
    { id: "B105", name: "Clean Code", author: "Robert C. Martin", total: 2 },
    { id: "B106", name: "Computer Networks", author: "Andrew Tanenbaum", total: 3 },
    { id: "B107", name: "Operating Systems", author: "Silberschatz", total: 3 },
    { id: "B108", name: "Introduction to Algorithms", author: "Cormen", total: 2 }
];

let books = JSON.parse(localStorage.getItem("libraryBooks"))
    || initialBooks;

let records = JSON.parse(localStorage.getItem("libraryRecords"))
    || [];

function saveData() {
    localStorage.setItem("libraryBooks", JSON.stringify(books));
    localStorage.setItem("libraryRecords", JSON.stringify(records));
}

// Use local calendar dates consistently
function dateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
        return false;
    }

    const date = new Date(value + "T00:00:00");
    return !isNaN(date.getTime()) &&
        dateString(date) === value;
}

function dayDifference(start, end) {
    return Math.round(
        (new Date(end + "T00:00:00").getTime() -
         new Date(start + "T00:00:00").getTime()) /
        86400000
    );
}

function getFineRate() {
    const input = document.getElementById("fineRate");
    const rate = Number(input.value);

    if (input.value.trim() === "" ||
        !Number.isFinite(rate) || rate < 0) {
        return null;
    }

    return rate;
}

function getAvailable(book) {
    return book.total - records.filter(
        record => record.bookId === book.id
    ).length;
}

function renderBooks() {
    const bookList = document.getElementById("bookList");
    const bookSelect = document.getElementById("bookSelect");

    bookList.innerHTML = "";
    bookSelect.innerHTML = "";

    books.forEach(book => {
        const row = document.createElement("tr");

        [
            book.id,
            book.name,
            book.author,
            book.total,
            getAvailable(book)
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        bookList.appendChild(row);

        if (getAvailable(book) > 0) {
            const option = document.createElement("option");
            option.value = book.id;
            option.textContent =
                `${book.name} (${getAvailable(book)} available)`;
            bookSelect.appendChild(option);
        }
    });

    if (!bookSelect.options.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No books available";
        bookSelect.appendChild(option);
    }
}

// Calculate fine up to the actual return date,
// or today's date if the book is still overdue.
function calculateFine(record, rate, endDate = dateString()) {
    const effectiveDate = endDate < record.dueDate
        ? record.dueDate
        : endDate;

    const daysLate = Math.max(
        0,
        dayDifference(record.dueDate, effectiveDate)
    );

    return {
        daysLate,
        amount: daysLate * rate
    };
}

function renderRecords() {
    const borrowList = document.getElementById("borrowList");
    borrowList.innerHTML = "";

    const rate = getFineRate();

    records.forEach(record => {
        const row = document.createElement("tr");

        const fine = rate === null
            ? null
            : calculateFine(record, rate);

        const values = [
            record.admissionNo,
            record.studentName,
            record.bookName,
            record.borrowDate,
            record.dueDate,
            fine === null
                ? "Invalid fine rate"
                : `₹${fine.amount.toFixed(2)}`
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 5 && fine && fine.daysLate > 0) {
                cell.style.color = "#dc2626";
                cell.style.fontWeight = "bold";
            }

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const button = document.createElement("button");

        button.textContent = "Return Book";
        button.className = "return-btn";
        button.onclick = () => returnBook(record.id);

        actionCell.appendChild(button);
        row.appendChild(actionCell);
        borrowList.appendChild(row);
    });
}

function borrowBook() {
    const admissionNo =
        document.getElementById("admissionNo").value.trim();

    const studentName =
        document.getElementById("studentName").value.trim();

    const bookId =
        document.getElementById("bookSelect").value;

    const borrowDate =
        document.getElementById("borrowDate").value;

    const dueDate =
        document.getElementById("borrowDueDate").value;

    const message = document.getElementById("borrowMessage");

    if (!admissionNo || !studentName || !bookId ||
        !borrowDate || !dueDate) {
        message.textContent = "Please fill in all required fields.";
        return;
    }

    if (!validDate(borrowDate) || !validDate(dueDate)) {
        message.textContent = "Please enter valid dates.";
        return;
    }

    if (dueDate < borrowDate) {
        message.textContent =
            "Return date cannot be before the borrow date.";
        return;
    }

    if (borrowDate > dateString()) {
        message.textContent = "Borrow date cannot be in the future.";
        return;
    }

    if (getFineRate() === null) {
        message.textContent = "Please enter a valid daily fine rate.";
        return;
    }

    const studentBooks = records.filter(
        record =>
            record.admissionNo.toLowerCase() ===
            admissionNo.toLowerCase()
    );

    if (studentBooks.length >= 3) {
        message.textContent =
            "Borrowing limit reached! A student can borrow only 3 books at a time.";
        return;
    }

    const book = books.find(item => item.id === bookId);

    if (!book || getAvailable(book) <= 0) {
        message.textContent = "This book is not available.";
        return;
    }

    if (studentBooks.some(record => record.bookId === bookId)) {
        message.textContent =
            "This student has already borrowed this book.";
        return;
    }

    records.push({
        id: Date.now().toString() +
            Math.random().toString(16).slice(2),
        admissionNo,
        studentName,
        bookId: book.id,
        bookName: book.name,
        borrowDate,
        dueDate
    });

    saveData();
    renderBooks();
    renderRecords();

    message.textContent =
        `Book successfully issued to ${studentName}.`;

    document.getElementById("admissionNo").value = "";
    document.getElementById("studentName").value = "";
    document.getElementById("borrowDate").value = "";
    document.getElementById("borrowDueDate").value = "";
}

function returnBook(recordId) {
    const record = records.find(item => item.id === recordId);
    if (!record) return;

    const rate = getFineRate();

    if (rate === null) {
        alert("Please enter a valid daily fine rate.");
        return;
    }

    const returnDate = prompt(
        "Enter the actual return date (YYYY-MM-DD):",
        dateString()
    );

    if (returnDate === null) return;

    if (!validDate(returnDate)) {
        alert("Please enter a valid date in YYYY-MM-DD format.");
        return;
    }

    if (returnDate < record.borrowDate) {
        alert("Return date cannot be before the borrow date.");
        return;
    }

    if (returnDate > dateString()) {
        alert("Actual return date cannot be in the future.");
        return;
    }

    const fine = calculateFine(record, rate, returnDate);

    document.getElementById("fineResult").textContent =
        `Student: ${record.studentName} | ` +
        `Admission No.: ${record.admissionNo} | ` +
        `Book: ${record.bookName} | ` +
        `Return date: ${returnDate} | ` +
        `Days late: ${fine.daysLate} | ` +
        `Total fine: ₹${fine.amount.toFixed(2)}`;

    records = records.filter(item => item.id !== recordId);

    saveData();
    renderBooks();
    renderRecords();

    alert(
        `Book returned successfully!\n` +
        `Days late: ${fine.daysLate}\n` +
        `Fine payable: ₹${fine.amount.toFixed(2)}`
    );
}

// Refresh the displayed fine when the daily rate changes
document.getElementById("fineRate").addEventListener("input", () => {
    renderRecords();
});

// Initialize the page
renderBooks();
renderRecords();

