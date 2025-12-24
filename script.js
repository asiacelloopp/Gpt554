// =====================================
// متغيرات عامة
// =====================================
let employees = [];
let currentUser = null;
let currentRole = null;
let isClockedIn = false;
const SESSION_KEY = "attendance_session_v1";

// =====================================
// تحميل الجلسة والبيانات
// =====================================
window.onload = () => {
  employees = JSON.parse(localStorage.getItem("employees") || "[]");
  const session = JSON.parse(localStorage.getItem(SESSION_KEY));

  // اخفاء كل الصفحات بالبداية
  loginPage.style.display = "flex";
  employeeDashboard.style.display = "none";
  adminDashboard.style.display = "none";

  if (!session || !session.role) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }

  if (session.role === "admin" && session.username) {
    currentRole = "admin";
    showAdmin();
    return;
  }

  if (session.role === "employee" && session.username) {
    const user = employees.find(e => e.username === session.username);
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    currentUser = user;
    currentRole = "employee";
    showEmployee();
  }

  renderEmployeeTable();
};

// =====================================
// تسجيل الدخول
// =====================================
function login() {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const role = roleSelect.value;

  if (!username || !password) return toast("أدخل اسم المستخدم وكلمة المرور", "error");

  if (role === "employee") {
    const user = employees.find(e => e.username === username && e.password === password);
    if (!user) return toast("بيانات غير صحيحة", "error");

    currentUser = user;
    currentRole = "employee";
    localStorage.setItem(SESSION_KEY, JSON.stringify({ role, username }));
    showEmployee();
    sendLocation();

  } else {
    currentRole = "admin";
    localStorage.setItem(SESSION_KEY, JSON.stringify({ role, username }));
    showAdmin();
  }

  renderEmployeeTable();
}

// =====================================
// عرض الصفحات
// =====================================
function showEmployee() {
  loginPage.style.display = "none";
  employeeDashboard.style.display = "flex";
  adminDashboard.style.display = "none";
  startCamera();
}

function showAdmin() {
  loginPage.style.display = "none";
  adminDashboard.style.display = "flex";
  employeeDashboard.style.display = "none";
}

// =====================================
// تسجيل الخروج
// =====================================
function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  currentRole = null;
  isClockedIn = false;

  loginPage.style.display = "flex";
  employeeDashboard.style.display = "none";
  adminDashboard.style.display = "none";
  toast("تم تسجيل الخروج بنجاح", "success");
}

// =====================================
// الموقع الجغرافي
// =====================================
function sendLocation() {
  if (!navigator.geolocation || !currentUser) return;
  navigator.geolocation.getCurrentPosition(pos => {
    currentUser.lastLocation = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude
    };
    save();
  });
}

// =====================================
// الكاميرا
// =====================================
function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => video.srcObject = stream)
    .catch(() => toast("فشل فتح الكاميرا", "error"));
}

// =====================================
// التقاط صورة + AI محاكاة
// =====================================
async function takePhoto() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  currentUser.imageData = canvas.toDataURL("image/png");
  save();

  // AI محاكاة
  const ok = await verifyFace(currentUser.imageData);
  if (ok) toast("تم التحقق من الوجه بنجاح ✅", "success");
}

// =====================================
// AI محاكاة
// =====================================
async function verifyFace(image) {
  try {
    // يمكن استبداله لاحقاً بالـ Backend الحقيقي
    await new Promise(res => setTimeout(res, 1000)); // محاكاة معالجة
    return true;
  } catch {
    toast("خطأ في التحقق من الوجه", "error");
    return false;
  }
}

// =====================================
// حضور وخروج
// =====================================
function clockIn() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");
  if (isClockedIn) return toast("أنت مسجل حضور مسبقاً", "error");

  isClockedIn = true;
  currentUser.present++;
  save();
  toast("✅ تم تسجيل الحضور", "success");
}

function clockOut() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");
  if (!isClockedIn) return toast("لم تسجل حضور", "error");

  isClockedIn = false;
  save();
  toast("👋 تم تسجيل الخروج", "success");
}

// =====================================
// إضافة موظف
// =====================================
function addEmployee() {
  const name = newEmployeeName.value.trim();
  const username = newEmployeeUsername.value.trim();
  const password = newEmployeePassword.value.trim();
  const img = newEmployeeImage.files[0];

  if (!name || !username || !password || !img) return toast("أكمل جميع الحقول", "error");
  if (employees.some(e => e.username === username)) return toast("اسم المستخدم موجود", "error");

  const reader = new FileReader();
  reader.onload = e => {
    employees.push({
      name,
      username,
      password,
      imageData: e.target.result,
      present: 0,
      absent: 0,
      lastLocation: null
    });
    save();
    toast("تم إضافة الموظف", "success");

    newEmployeeName.value = "";
    newEmployeeUsername.value = "";
    newEmployeePassword.value = "";
    newEmployeeImage.value = "";
  };
  reader.readAsDataURL(img);
}

// =====================================
// جدول المدير
// =====================================
function renderEmployeeTable() {
  if (!employeeTable) return;
  employeeTable.innerHTML = "";

  employees.forEach(emp => {
    const loc = emp.lastLocation ? `${emp.lastLocation.lat}, ${emp.lastLocation.lng}` : "-";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${emp.name}</td>
      <td>${emp.username}</td>
      <td>${emp.present}</td>
      <td>${emp.absent}</td>
      <td>${loc}</td>
      <td><button class="btn-primary" onclick="viewEmployee('${emp.username}')">عرض</button></td>
    `;
    employeeTable.appendChild(tr);
  });
}

// =====================================
// عرض بيانات موظف
// =====================================
function viewEmployee(username) {
  const emp = employees.find(e => e.username === username);
  if (!emp) return;

  let info = `اسم الموظف: ${emp.name}\nالحضور: ${emp.present}\nالغياب: ${emp.absent}\nآخر موقع: ${emp.lastLocation ? emp.lastLocation.lat + ", " + emp.lastLocation.lng : "-"}`;

  if (emp.imageData) {
    const win = window.open("");
    win.document.write(`<h3>${info}</h3><img src="${emp.imageData}" style="max-width:300px;">`);
  } else {
    alert(info);
  }
}

// =====================================
// حفظ البيانات
// =====================================
function save() {
  localStorage.setItem("employees", JSON.stringify(employees));
  renderEmployeeTable();
}

// =====================================
// Toast حديث
// =====================================
function toast(msg, type = "success") {
  toastBox.textContent = msg;
  toastBox.className = `toast ${type} show`;
  setTimeout(() => toastBox.className = "toast", 3000);
}