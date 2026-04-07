# 📚 Google Classroom Clone - To'liq Tizim

## 🎯 Umumiy Ma'lumot

Ziyo-Flix ilovasiga Google Classroom o'xshash to'liq funksional sinf boshqaruv tizimi qo'shildi. Tizim **O'qituvchi (Teacher)** va **O'quvchi (Student)** rollari uchun alohida funksiyalarga ega.

---

## 📁 Fayl Strukturasi

```
src/
├── services/
│   └── apiClassroom.js          # API xizmati (fake data bilan)
├── screens/
│   └── classroom/
│       ├── ClassroomListScreen.js      # Sinflar ro'yxati
│       ├── ClassroomDetailScreen.js    # Sinf detallari (asosiy ekran)
│       ├── TeacherProfileScreen.js     # O'qituvchi profili
│       └── tabs/
│           ├── StreamTab.js            # Oqim (e'lonlar)
│           ├── ClassworkTab.js         # Darslar (topshiriqlar)
│           ├── SubmissionsTab.js       # Topshirilgan ishlar
│           ├── QuestionsTab.js         # Savollar
│           ├── StudentsTab.js          # O'quvchilar
│           └── GradesTab.js            # Baholar
└── navigation/
    └── index.js                 # Yangilangan navigatsiya
```

---

## 🎨 Dizayn Xususiyatlari

### ✅ Tema Qo'llab-quvvatlash
- **Kun rejimi** va **Tun rejimi** to'liq qo'llab-quvvatlanadi
- Barcha ranglar `ThemeContext` dan olinadi
- Dinamik rang o'zgarishlari

### ✅ Responsive Dizayn
- **Telefon** (mobil)
- **Planshet** (tablet)
- **Noutbuk** (desktop)
- Barcha o'lchamlar uchun moslashtirilgan

### ✅ Hover Effektlari
- Tugmalar ustiga bosganda tooltip ko'rinadi
- Interaktiv elementlar aniq ko'rsatilgan
- Foydalanuvchi tajribasi yaxshilangan

---

## 👨‍🏫 O'QITUVCHI (TEACHER) FUNKSIYALARI

### 1️⃣ Sinf Yaratish
**Modal:** `CreateClassroomModal`
- ✅ Sinf nomi
- ✅ Fan nomi
- ✅ Xona raqami
- ✅ Sinf kodi (unique)
- ✅ Rang tanlash (6 ta rang)
- ✅ Maxfiy sinf (parol bilan)
- ✅ Tavsif

### 2️⃣ Dashboard Tablar

#### 📌 Oqim (Stream)
- E'lonlar joylash
- Materiallar ulashish
- Izohlar ko'rish
- Fayllar yuklash

#### 📌 Darslar (Classwork)
**4 xil material yaratish:**

**📄 Material**
- Darslik, video, havola ulashish
- Mavzu bo'yicha guruhlash

**📝 Topshiriq (Assignment)**
- Sarlavha va tavsif
- Topshirish muddati (deadline)
- Ball (points)
- Mavzu tanlash
- Fayllar yuklash

**❓ Savol (Question)**
- Savol berish
- Javoblarni ko'rish
- Muhokama qilish

**📊 Test (Quiz)**
- Test yaratish
- Vaqt chegarasi (daqiqada)
- Savollar soni
- O'tish balli (%)
- Avtomatik baholash

#### 📌 Topshirilgan (Submissions)
- Barcha topshirilgan ishlar
- Baho qo'yish modali
- Fikr-mulohaza yozish
- Fayllarni ko'rish

#### 📌 Savollar (Questions)
- Berilgan savollar ro'yxati
- Javoblar soni
- Sana va vaqt

#### 📌 O'quvchilar (Students)
- O'quvchilar ro'yxati
- Har bir o'quvchi detallari
- **O'quvchi Modal:**
  - Shaxsiy ma'lumotlar
  - Statistika (topshirilgan, o'rtacha baho, davomat)
  - Baholar ro'yxati
  - Topshirilgan vazifalar

#### 📌 Baholar (Grades)
- Barcha o'quvchilar baholar jadvali
- O'rtacha ball hisobi
- Rang kodlari (90%+ yashil, 70%+ ko'k, 50%+ sariq, <50% qizil)

### 3️⃣ O'qituvchi Profili
- Shaxsiy ma'lumotlar
- Statistika (sinflar, o'quvchilar, topshiriqlar)
- Tajriba va ta'lim
- Sozlamalar

---

## 👨‍🎓 O'QUVCHI (STUDENT) FUNKSIYALARI

### 1️⃣ Sinfga Qo'shilish
**Modal:** `JoinClassroomModal`
- Sinf kodini kiritish
- Maxfiy sinf uchun parol
- Avtomatik qo'shilish

### 2️⃣ Dashboard Tablar

#### 📌 Oqim (Stream)
- E'lonlarni ko'rish
- Izoh qoldirish
- Fayllarni yuklab olish

#### 📌 Darslar (Classwork)
- Barcha topshiriqlar
- Deadline ko'rish
- Topshiriq yuklash
- Test yechish
- Materiallarni ko'rish

#### 📌 Savollar (Questions)
- Savollarni ko'rish
- Javob berish
- Boshqa javoblarni ko'rish

---

## 🎯 API Funksiyalari (apiClassroom.js)

### Umumiy
```javascript
classroomAPI.getMyClassrooms(role)      // Mening sinflarim
classroomAPI.getClassroom(classroomId)  // Sinf detallari
```

### O'qituvchi
```javascript
classroomAPI.createClassroom(data)      // Sinf yaratish
classroomAPI.createPost(id, data)       // E'lon joylash
classroomAPI.createAssignment(id, data) // Topshiriq yaratish
classroomAPI.createTopic(id, name)      // Mavzu yaratish
classroomAPI.gradeSubmission(id, grade) // Baho qo'yish
```

### O'quvchi
```javascript
classroomAPI.joinClassroom(code, pass)  // Sinfga qo'shilish
classroomAPI.submitAssignment(id, files)// Topshiriq yuklash
classroomAPI.submitTest(id, answers)    // Test topshirish
```

### Ma'lumotlar
```javascript
classroomAPI.getPosts(classroomId)      // E'lonlar
classroomAPI.getAssignments(classroomId)// Topshiriqlar
classroomAPI.getStudents(classroomId)   // O'quvchilar
classroomAPI.getGrades(classroomId)     // Baholar
classroomAPI.getSubmissions(assignId)   // Topshirilgan ishlar
classroomAPI.getStudentDetail(id, cId)  // O'quvchi detallari
```

---

## 🎨 Rang Sxemasi

### Sinf Ranglari
- 🔵 Moviy: `#1976d2`
- 🟠 To'q sariq: `#f57c00`
- 🟣 Binafsha: `#7b1fa2`
- 🟢 Yashil: `#388e3c`
- 🔴 Qizil: `#d32f2f`
- 🌸 Pushti: `#c2185b`

### Status Ranglari
- ✅ Baholangan: `#388e3c` (yashil)
- ⏳ Topshirilgan: `#f57c00` (sariq)
- ❌ Kechikkan: `#d32f2f` (qizil)

---

## 📱 Navigatsiya

### Bottom Tab
```
Home → Reels → Movies → Course → Classroom → Channels
```

### Stack Navigation
```
ClassroomList → ClassroomDetail → TeacherProfile
```

### Tab Navigation (ClassroomDetail ichida)
**O'qituvchi:**
```
Oqim → Darslar → Topshirilgan → Savollar → O'quvchilar → Baholar
```

**O'quvchi:**
```
Oqim → Darslar → Savollar
```

---

## 🔧 Keyingi Qadamlar (API integratsiyasi)

1. **Backend API yaratish**
   - `/api/classrooms/` endpoints
   - Authentication va authorization
   - File upload qo'llab-quvvatlash

2. **Real-time yangilanishlar**
   - WebSocket yoki Pusher
   - Yangi e'lonlar bildirishnomasi
   - Baho qo'yilganda xabar

3. **Qo'shimcha funksiyalar**
   - Google Drive integratsiyasi
   - Google Meet integratsiyasi
   - Calendar integratsiyasi
   - Plagiarism checker

4. **Optimizatsiya**
   - Caching strategiyasi
   - Lazy loading
   - Performance optimization

---

## 🎓 Foydalanish

### O'qituvchi sifatida:
1. "Sinflar" tabiga o'ting
2. "+" tugmasini bosing
3. Sinf ma'lumotlarini kiriting
4. Sinf yaratildi!
5. Sinfga kiring va materiallar qo'shing

### O'quvchi sifatida:
1. "Sinflar" tabiga o'ting
2. "+" tugmasini bosing
3. Sinf kodini kiriting
4. Sinfga qo'shildingiz!
5. Topshiriqlarni bajaring

---

## ✨ Xususiyatlar

- ✅ To'liq responsive dizayn
- ✅ Kun/Tun rejimi
- ✅ Hover tooltips
- ✅ Modal oynalar
- ✅ Form validatsiyasi
- ✅ Loading states
- ✅ Empty states
- ✅ Error handling
- ✅ Fake data (test uchun)
- ✅ Chiroyli UI/UX

---

## 📝 Eslatma

Hozircha barcha ma'lumotlar **fake data** bilan ishlaydi. Real API tayyor bo'lgach, `apiClassroom.js` faylidagi funksiyalarni real endpoint larga ulash kerak.

---

**Yaratildi:** 2024
**Versiya:** 1.0.0
**Til:** React Native + Expo
