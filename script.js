import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCqR7nIMcDgqQXA61fwC-8OAcl-S1OKuAs",
  authDomain: "attendance-app-a1d09.firebaseapp.com",
  projectId: "attendance-app-a1d09",
  storageBucket: "attendance-app-a1d09.firebasestorage.app",
  messagingSenderId: "567225746759",
  appId: "1:567225746759:web:f4aa38b9b3a89e0e673862"
};

const API_URL = "https://script.google.com/macros/s/AKfycbwBDC1ygM9or6CiVeUsp-phrCd_yr8iq9_OZnSOctIkY2kZVOqV-viLHYhPaS8vShSTKw/exec";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const googleLoginBtn = document.getElementById("googleLoginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userInfo = document.getElementById("userInfo");
const appContent = document.getElementById("appContent");

const attendanceDateInput = document.getElementById("attendanceDate");
const showBatchesBtn = document.getElementById("showBatchesBtn");
const batchSelect = document.getElementById("batchSelect");
const showStudentsBtn = document.getElementById("showStudentsBtn");
const loadExistingBtn = document.getElementById("loadExistingBtn");
const studentsContainer = document.getElementById("studentsContainer");
const saveAttendanceBtn = document.getElementById("saveAttendanceBtn");
const updateAttendanceBtn = document.getElementById("updateAttendanceBtn");
const messageBox = document.getElementById("messageBox");

let currentStudents = [];
let isSaving = false;
let currentUserEmail = "";
let currentUserName = "";

setDefaultDate();

function setDefaultDate() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  attendanceDateInput.value = `${yyyy}-${mm}-${dd}`;
}

function showMessage(message, type = "success") {
  messageBox.style.display = "block";
  messageBox.className = type;
  messageBox.textContent = message;
}

function clearMessage() {
  messageBox.style.display = "none";
  messageBox.className = "";
  messageBox.textContent = "";
}

function setSavingState(saving, buttonType = "save") {
  isSaving = saving;

  if (buttonType === "save") {
    saveAttendanceBtn.disabled = saving;
    saveAttendanceBtn.textContent = saving ? "Saving..." : "Save Attendance";
  } else {
    updateAttendanceBtn.disabled = saving;
    updateAttendanceBtn.textContent = saving ? "Updating..." : "Update Attendance";
  }
}

function getFormValues() {
  return {
    teacherEmail: currentUserEmail,
    batchName: batchSelect.value,
    attendanceDate: attendanceDateInput.value
  };
}

googleLoginBtn.addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    console.error(error);
    showMessage("Google sign-in failed", "error");
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    showMessage("Sign out failed", "error");
  }
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUserEmail = (user.email || "").toLowerCase();
    currentUserName = user.displayName || "";

    userInfo.innerHTML = `
      <p><strong>${currentUserName}</strong></p>
      <p>${currentUserEmail}</p>
    `;

    googleLoginBtn.style.display = "none";
    logoutBtn.style.display = "inline-block";
    appContent.style.display = "block";
  } else {
    currentUserEmail = "";
    currentUserName = "";
    userInfo.innerHTML = "";
    googleLoginBtn.style.display = "block";
    logoutBtn.style.display = "none";
    appContent.style.display = "none";
    batchSelect.innerHTML = `<option value="">-- Select Batch --</option>`;
    studentsContainer.innerHTML = `<p class="empty-state">No students shown yet.</p>`;
  }
});

showBatchesBtn.addEventListener("click", async () => {
  clearMessage();

  const { teacherEmail } = getFormValues();

  if (!teacherEmail) {
    showMessage("Please sign in first", "error");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}?action=getBatches&teacherEmail=${encodeURIComponent(teacherEmail)}`
    );
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message || "Failed to show batches", "error");
      return;
    }

    batchSelect.innerHTML = `<option value="">-- Select Batch --</option>`;

    if (!data.batches || data.batches.length === 0) {
      showMessage("No batches found for this teacher", "error");
      return;
    }

    data.batches.forEach((batch) => {
      const option = document.createElement("option");
      option.value = batch;
      option.textContent = batch;
      batchSelect.appendChild(option);
    });

    showMessage("Batches loaded successfully");
  } catch (error) {
    console.error(error);
    showMessage("Error showing batches", "error");
  }
});

showStudentsBtn.addEventListener("click", async () => {
  clearMessage();
  const { batchName } = getFormValues();

  if (!batchName) {
    showMessage("Please select a batch", "error");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}?action=getStudents&batchName=${encodeURIComponent(batchName)}`
    );
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message || "Failed to show students", "error");
      return;
    }

    currentStudents = data.students || [];
    renderStudents(currentStudents, false);
    showMessage("Students loaded successfully");
  } catch (error) {
    console.error(error);
    showMessage("Error showing students", "error");
  }
});

loadExistingBtn.addEventListener("click", async () => {
  clearMessage();

  const { teacherEmail, batchName, attendanceDate } = getFormValues();

  if (!teacherEmail) {
    showMessage("Please sign in first", "error");
    return;
  }

  if (!batchName || !attendanceDate) {
    showMessage("Please select batch and date", "error");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}?action=getExistingAttendance&teacherEmail=${encodeURIComponent(teacherEmail)}&batchName=${encodeURIComponent(batchName)}&attendanceDate=${encodeURIComponent(attendanceDate)}`
    );
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message || "Failed to load existing attendance", "error");
      return;
    }

    currentStudents = data.students || [];
    if (currentStudents.length === 0) {
      showMessage("No existing attendance found", "error");
      return;
    }

    renderStudents(currentStudents, true);
    showMessage("Existing attendance loaded successfully");
  } catch (error) {
    console.error(error);
    showMessage("Error loading existing attendance", "error");
  }
});

function renderStudents(students, withExistingStatus = false) {
  if (!students || students.length === 0) {
    studentsContainer.innerHTML = `<p class="empty-state">No students found for this batch.</p>`;
    return;
  }

  let html = `
    <div class="student-table">
      <div class="student-row student-header">
        <div class="student-cell">ID</div>
        <div class="student-cell">Name</div>
        <div class="student-cell">Parent Mobile</div>
        <div class="student-cell checkbox-center">Present</div>
      </div>
  `;

  students.forEach((student, index) => {
    const checked = withExistingStatus && student.status === "Present" ? "checked" : "";

    html += `
      <div class="student-row">
        <div class="student-cell" data-label="ID">${student.studentId}</div>
        <div class="student-cell" data-label="Student Name">${student.studentName}</div>
        <div class="student-cell" data-label="Parent Mobile">${student.parentMobile}</div>
        <div class="student-cell checkbox-center" data-label="Present">
          <input type="checkbox" class="presentCheckbox" data-index="${index}" ${checked}>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  studentsContainer.innerHTML = html;
}

function buildRecordsFromUI() {
  const checkboxes = document.querySelectorAll(".presentCheckbox");

  return currentStudents.map((student, index) => {
    const isPresent = checkboxes[index]?.checked || false;
    return {
      studentId: student.studentId,
      studentName: student.studentName,
      parentMobile: student.parentMobile,
      status: isPresent ? "Present" : "Absent"
    };
  });
}

saveAttendanceBtn.addEventListener("click", async () => {
  clearMessage();
  if (isSaving) return;

  const { teacherEmail, batchName, attendanceDate } = getFormValues();

  if (!teacherEmail || !batchName || !attendanceDate || currentStudents.length === 0) {
    showMessage("Please sign in, select date and batch, then show students", "error");
    return;
  }

  try {
    setSavingState(true, "save");

    const formBody = new URLSearchParams();
    formBody.append("payload", JSON.stringify({
      action: "saveAttendance",
      teacherEmail,
      batchName,
      attendanceDate,
      records: buildRecordsFromUI()
    }));

    const response = await fetch(API_URL, { method: "POST", body: formBody });
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message || "Failed to save attendance", "error");
      return;
    }

    showMessage("Attendance saved successfully", "success");
  } catch (error) {
    console.error(error);
    showMessage("Error saving attendance", "error");
  } finally {
    setSavingState(false, "save");
  }
});

updateAttendanceBtn.addEventListener("click", async () => {
  clearMessage();
  if (isSaving) return;

  const { teacherEmail, batchName, attendanceDate } = getFormValues();

  if (!teacherEmail || !batchName || !attendanceDate || currentStudents.length === 0) {
    showMessage("Please sign in, select date and batch, then show students", "error");
    return;
  }

  try {
    setSavingState(true, "update");

    const formBody = new URLSearchParams();
    formBody.append("payload", JSON.stringify({
      action: "updateAttendance",
      teacherEmail,
      batchName,
      attendanceDate,
      records: buildRecordsFromUI()
    }));

    const response = await fetch(API_URL, { method: "POST", body: formBody });
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message || "Failed to update attendance", "error");
      return;
    }

    showMessage("Attendance updated successfully", "success");
  } catch (error) {
    console.error(error);
    showMessage("Error updating attendance", "error");
  } finally {
    setSavingState(false, "update");
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(console.error);
  });
}