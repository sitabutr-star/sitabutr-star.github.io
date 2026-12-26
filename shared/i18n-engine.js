(function (global) {
  "use strict";

  var LANG_KEY = "sitabutr_lang_v1";
  var THEME_KEY = "sitabutr_theme_v1";
  var origTextMap = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var currentLang = "th";
  try {
    var saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "zh" || saved === "th") currentLang = saved;
  } catch (_e) {}

  // Exact Thai -> { en, zh } dictionary (covers Portal, Login, RBAC, Parent, and all 20 sub-apps)
  var DICT = {
    "โรงเรียนสีตบุตรบำรุง": { en: "Sitabutr Bamrung School", zh: "诗达布班隆学校" },
    "ศูนย์รวมระบบงานดิจิทัล": { en: "Digital School Workspace", zh: "学校数字化工作平台" },
    "เข้าสู่ระบบเจ้าหน้าที่": { en: "Staff Sign In", zh: "教职工登录" },
    "เข้าสู่ระบบผู้ปกครอง": { en: "Parent Sign In", zh: "家长登录" },
    "กรอกรหัสประจำตัวและเบอร์โทรศัพท์ เพื่อเข้าสู่ระบบตามสิทธิ์กลุ่มงานที่ได้รับ": {
      en: "Enter your Staff ID and Phone Number to access your authorized workspace.",
      zh: "请输入您的教职工编号和手机号码以登录授权系统。"
    },
    "รหัสประจำตัว": { en: "Staff ID", zh: "教职工编号" },
    "เบอร์โทรศัพท์": { en: "Phone Number", zh: "手机号码" },
    "เช่น SBS01, SB001, 00118": { en: "e.g. SBS01, SB001, 00118", zh: "例如 SBS01, SB001, 00118" },
    "กรอกเบอร์โทรศัพท์ 10 หลัก": { en: "Enter 10-digit phone number", zh: "请输入10位手机号码" },
    "จดจำการเข้าสู่ระบบบนอุปกรณ์นี้": { en: "Remember me on this device", zh: "在此设备上记住登录状态" },
    "เข้าสู่ระบบ": { en: "Sign In", zh: "登录" },
    "ออกจากระบบ": { en: "Sign Out", zh: "退出登录" },
    "เข้าสู่ระบบบุคลากร": { en: "Staff Sign In", zh: "教职工登录" },
    "สิทธิ์และช่องทางเข้าใช้งาน": { en: "Access Roles & Channels", zh: "权限与登录通道" },
    "จัดการระบบและสิทธิ์เมนูทุกกลุ่ม": { en: "Manage system & all menu permissions", zh: "管理全校系统与菜单权限" },
    "ครูและบุคลากร": { en: "Teachers & Staff", zh: "教师与教职工" },
    "ใช้งานระบบตามกลุ่มงานที่ได้รับ": { en: "Access modules assigned to your role", zh: "使用所属部门授权功能" },
    "เข้าใช้งานสำหรับนักเรียน / บุคคลทั่วไป (สอบ / เลือกตั้ง / สมัครเรียน / สมัครงานบุคลากร)": {
      en: "Student / Public Access (Exam / Election / Admission / Job Application)",
      zh: "学生 / 访客入口（考试 / 选举 / 招生 / 招聘报名）"
    },
    "สมัครงานบุคลากร": { en: "Staff Job Application", zh: "教职工招聘报名" },
    "เพิ่มบุคลากรใหม่": { en: "Add New Staff", zh: "新增教职工" },
    "ผู้สมัครงานรอพิจารณา": { en: "Pending Applicants", zh: "待审核应聘者" },
    "ยังไม่ระบุกลุ่ม": { en: "Unassigned Group", zh: "未分组" },
    "อนุมัติรับเข้าเป็นบุคลากร": { en: "Approve as Staff", zh: "批准录用为教职工" },
    "เพิ่มนักเรียนใหม่": { en: "Add New Student", zh: "新增学生档案" },
    "แก้ไขประวัตินักเรียน": { en: "Edit Student Profile", zh: "编辑学生档案" },
    "ลบข้อมูล": { en: "Delete Record", zh: "删除记录" },
    "หน้าหลัก (Dashboard)": { en: "Home (Dashboard)", zh: "首页仪表板 (Dashboard)" },
    "แดชบอร์ดภาพรวม": { en: "School Overview Dashboard", zh: "全校数据总览仪表板" },
    "นักเรียนทั้งหมด": { en: "Total Students", zh: "在校学生总数" },
    "บุคลากรทั้งหมด": { en: "Total Personnel", zh: "教职工总数" },
    "ชุดข้อสอบออนไลน์": { en: "Online Exams", zh: "在线考试套数" },
    "ข่าวประชาสัมพันธ์ล่าสุด": { en: "Latest Announcements", zh: "最新校园公告" },
    "ทางลัดระบบงานตามสิทธิ์": { en: "Quick Access (Authorized Modules)", zh: "授权功能快捷入口" },
    "สัดส่วนบุคลากรตามกลุ่มงาน": { en: "Personnel by Department", zh: "各部门教职工分布" },
    "รีเฟรชข้อมูล": { en: "Refresh Data", zh: "刷新数据" },
    "ใบสมัครงานรอพิจารณา": { en: "Pending Applications", zh: "待审核应聘申请" },
    "เข้าใช้งานสำหรับนักเรียน / บุคคลทั่วไป (สอบ / เลือกตั้ง / สมัครเรียน)": {
      en: "Student / Public Access (Exam / Election / Admission)",
      zh: "学生 / 访客入口（考试 / 选举 / 招生）"
    },
    "ติดตั้งแอปพลิเคชันลงเครื่อง (PWA: PC / Android / iOS)": {
      en: "Install App on Device (PWA: PC / Android / iOS)",
      zh: "安装应用到设备（PWA: 电脑 / 安卓 / iOS）"
    },
    "เชื่อมต่อปลอดภัยด้วย Encrypted Session & RBAC": {
      en: "Secured with Encrypted Session & RBAC",
      zh: "采用加密会话与 RBAC 权限保护"
    },
    "20 ระบบงานหลัก": { en: "20 Core Modules", zh: "20 大核心系统" },
    "สลับงานทันใจผ่านแถบเมนูซ้าย": { en: "Switch apps instantly via left sidebar", zh: "通过左侧菜单栏快速切换" },
    "8 กลุ่มสิทธิ์ RBAC": { en: "8 RBAC Groups", zh: "8 个 RBAC 权限组" },
    "แยกสิทธิ์ตามตำแหน่งและรายบุคคล": { en: "Role & individual staff permissions", zh: "按岗位与个人分配权限" },
    "ฐานข้อมูลกลางเดียว": { en: "Unified Central DB", zh: "统一中央数据库" },
    "ข้อมูลนักเรียนและบุคลากรเชื่อมตรง": { en: "Live student & staff records synced", zh: "学生与教职工数据实时同步" },
    "รองรับ PWA ทุกอุปกรณ์": { en: "Cross-Device PWA", zh: "全设备 PWA 支持" },
    "ใช้งานได้ทั้ง PC, Tablet และมือถือ": { en: "Works on PC, Tablet & Mobile", zh: "支持电脑、平板与手机" },
    "ปีการศึกษา 2569": { en: "Academic Year 2026", zh: "2026 学年" },
    "ค้นหาระบบงาน...": { en: "Search modules...", zh: "搜索系统..." },
    "ไม่พบระบบงานที่ค้นหา": { en: "No matching modules found", zh: "未找到匹配的系统" },
    "ฝ่ายบริหารงานวิชาการ": { en: "Academic Affairs", zh: "教务管理部" },
    "ฝ่ายบริการกิจการนักเรียน": { en: "Student Affairs", zh: "学生事务部" },
    "ฝ่ายบริหารงานงบประมาณและบุคคล": { en: "Budget & Personnel", zh: "财务与人事部" },
    "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร": { en: "General & Communications", zh: "总务与宣传部" },
    "ร้านค้าสวัสดิการและอื่นๆ": { en: "Welfare & Infirmary", zh: "福利与医务" },
    "เตรียมอนุบาล / อนุบาล": { en: "Kindergarten", zh: "学前 / 幼儿园" },
    "การควบคุมระบบ": { en: "System Control", zh: "系统控制" },
    "ควบคุมระบบและสิทธิ์": { en: "System & RBAC Control", zh: "系统与权限控制" },
    "ควบคุมระบบสอบ (Admin)": { en: "Exam Control (Admin)", zh: "考试总控 (管理员)" },
    "จัดการสิทธิ์เมนู (RBAC)": { en: "Manage Permissions (RBAC)", zh: "菜单权限管理 (RBAC)" },
    "ติดตั้งแอป PWA": { en: "Install PWA App", zh: "安装 PWA 应用" },
    "ระบบสอบ Online": { en: "Online Exam", zh: "在线考试系统" },
    "ระบบจัดตารางสอน": { en: "Class Timetable", zh: "课程表系统" },
    "ระบบนิเทศการสอน": { en: "Teaching Supervision", zh: "教学督导系统" },
    "ระบบหลักสูตร": { en: "Curriculum", zh: "课程管理" },
    "ระบบเอกสารสำคัญ": { en: "Official Documents", zh: "重要学籍文档" },
    "ลงทะเบียนนักเรียนใหม่": { en: "Student Admission", zh: "新生报名系统" },
    "ใบรายชื่อนักเรียน": { en: "Student Roster", zh: "学生花名册" },
    "ระบบมอบหมายงาน": { en: "Task Assignment", zh: "任务分配系统" },
    "เลือกตั้งสภานักเรียน": { en: "Student Election", zh: "学生会选举" },
    "ระบบเช็คชื่อนักเรียน": { en: "Student Attendance", zh: "学生考勤系统" },
    "ข้อมูลบุคลากร": { en: "Staff Directory (HR)", zh: "教职工人事信息" },
    "ระบบลางาน": { en: "Leave Requests", zh: "请假审批系统" },
    "ระบบเข้างาน": { en: "Staff Attendance", zh: "教职工考勤打卡" },
    "บันทึกเวรประจำวัน": { en: "Daily Duty Log", zh: "每日值班记录" },
    "ประชาสัมพันธ์": { en: "Public Relations", zh: "新闻公告" },
    "บัตรประจำตัว": { en: "ID Card Studio", zh: "校园卡制作" },
    "ร้านค้าสวัสดิการ": { en: "Welfare Shop (POS)", zh: "校园福利商店" },
    "ห้องพยาบาล": { en: "Infirmary & Health", zh: "校医室与健康" },
    "ระบบเติมเงิน": { en: "Wallet Top-up", zh: "校园卡充值" },
    "พัฒนาการปฐมวัย": { en: "Kindergarten Dev", zh: "幼儿发展评估" },
    "ผู้ดูแลระบบ (Admin)": { en: "Administrator", zh: "系统管理员" },
    "นักเรียน / บุคคลทั่วไป": { en: "Student / Guest", zh: "学生 / 访客" },
    "นักเรียน": { en: "Student", zh: "学生" },
    "กำหนดสิทธิ์การเข้าเมนู (แยกตามกลุ่มและรายบุคคล)": {
      en: "Menu Access Control (Groups & Staff IDs)",
      zh: "菜单访问权限控制（按分组与个人编号）"
    },
    "สิทธิ์ตามกลุ่ม (7 กลุ่ม)": { en: "Group Matrix (7 Groups)", zh: "分组权限矩阵（7 组）" },
    "สิทธิ์เฉพาะบุคคล (Override)": { en: "Staff ID Permissions", zh: "个人编号权限" },
    "ทะเบียนเมนูอัตโนมัติ (Sync)": { en: "Dynamic Menu Registry", zh: "动态菜单注册表" },
    "บันทึกสิทธิ์ทั้งตาราง": { en: "Save Group Matrix", zh: "保存分组权限" },
    "บันทึกสิทธิ์รายบุคคล": { en: "Save Staff Permissions", zh: "保存个人权限" },
    "ซิงค์ทะเบียนเมนูเข้าฐานข้อมูล": { en: "Sync Menu Registry to DB", zh: "同步菜单到数据库" },
    "แต่งตั้งเป็นผู้ดูแลระบบหลัก (System Admin)": {
      en: "Appoint as System Admin",
      zh: "任命为系统总管理员 (System Admin)"
    },
    "ค้นหาชื่อหรือรหัสบุคลากร...": { en: "Search staff name or ID...", zh: "搜索教职工姓名或编号..." },
    "ปิด": { en: "Close", zh: "关闭" },
    "บันทึก": { en: "Save", zh: "保存" },
    "ค้นหา": { en: "Search", zh: "搜索" },
    "รีเฟรช": { en: "Refresh", zh: "刷新" },
    "ลบ": { en: "Delete", zh: "删除" },
    "แก้ไข": { en: "Edit", zh: "编辑" },
    "เชื่อมต่อฐานข้อมูลกลางแบบเรียลไทม์": { en: "Live Central DB Sync", zh: "实时连接中央数据库" },
    "แผงควบคุม": { en: "Dashboard", zh: "控制面板" },
    "บันทึกการรักษา": { en: "New Visit / Visits", zh: "就诊记录" },
    "สุขภาพนักเรียน": { en: "Student Health", zh: "学生健康" },
    "สุขภาพบุคลากร": { en: "Personnel Health", zh: "教职工健康" },
    "ประเมินผล BMI": { en: "BMI & Nutrition", zh: "BMI 营养评估" },
    "รายงานสุขภาพ & การรักษา": { en: "Health Reports", zh: "综合健康报告" },
    "ผู้รับบริการวันนี้": { en: "Visits Today", zh: "今日就诊" },
    "กำลังนอนพัก": { en: "Resting in Bed", zh: "观察休息中" },
    "ประเมิน BMI แล้ว": { en: "BMI Assessed", zh: "已测 BMI" },
    "ระบบบริหารจัดการห้องพยาบาล ภาวะโภชนาการ & คลังยา": {
      en: "Infirmary, Nutrition & Pharmacy Management",
      zh: "校医室、营养状况与药房管理系统"
    },
    "ปุ่มดำเนินการด่วน (Quick Actions Grid)": {
      en: "Quick Actions Grid",
      zh: "快捷操作面板 (Quick Actions)"
    },
    "แผนภูมิวงกลมแสดงสถิติอาการเจ็บป่วยที่พบบ่อย (วิเคราะห์จากอาการสำคัญแรกที่พบ)": {
      en: "Common Illness Statistics Pie Chart (Primary Symptom Analysis)",
      zh: "常见症状统计饼图（基于首诊主要症状分析）"
    },
    "ระบบห้องพยาบาล": { en: "Infirmary System", zh: "校医室系统" },
    "ไปที่บันทึกการรักษา (ดูประวัติทั้งหมด)": {
      en: "Go to Visits (View All History)",
      zh: "前往就诊记录（查看全部历史）"
    },
    "ยอดบันทึกทั้งหมด": { en: "Total Records", zh: "总记录数" },
    "พิมพ์ชื่อเพื่อกรอง...": { en: "Type name to filter...", zh: "输入姓名筛选..." },
    "พิมพ์รหัส (เช่น 00123) หรือชื่อ": { en: "Enter student ID or name", zh: "输入学号或姓名" },
    "เลขประจำตัวนักเรียน": { en: "Student ID", zh: "学号" },
    "รหัสผ่าน": { en: "Password", zh: "密码" },
    "ดูแลบุตรหลานใกล้ชิดทุกวัน": { en: "Stay Connected with Your Child Daily", zh: "每天贴心关注孩子成长" },
    "ครบวงจรในหนึ่งเดียว": { en: "All-in-One School Platform", zh: "一站式校园平台" },
    "เชื่อมตรงกับฐานข้อมูลกลางของโรงเรียน": { en: "Directly synced with the school's central database", zh: "直连学校中央数据库实时同步" },
    "PARENT SECURE SIGN IN": { en: "PARENT SECURE SIGN IN", zh: "家长安全登录" },
    "SECURE SIGN IN": { en: "SECURE SIGN IN", zh: "安全登录" },
    "ติดตามผลการเรียน การเข้าเรียน และสถานะสุขภาพของบุตรหลานแบบเรียลไทม์ ปลอดภัยด้วยระบบยืนยันตัวตนมาตรฐานโรงเรียน": {
      en: "Track your child's grades, attendance, and health status in real time with school-grade secure authentication.",
      zh: "实时查看孩子的学业成绩、考勤与健康状况，采用校园级安全身份认证。"
    },
    "ระบบสารสนเทศผู้ปกครอง": { en: "Parent Information Portal", zh: "家长信息服务平台" },
    "กลับไปหน้าหลักสำหรับเจ้าหน้าที่และนักเรียน": { en: "Back to Staff & Student Portal", zh: "返回教职工与学生门户" },
    "งานประจำวันของครูผู้สอน": { en: "Teacher Daily Workspace", zh: "教师日常工作台" },
    "สแกนหน้าเข้างาน": { en: "Face Check-in (Kiosk)", zh: "人脸考勤打卡" },
    "ลงเวลาเวรประจำวัน": { en: "Duty Check-in", zh: "每日值班签到" },
    "ประวัติเวรของฉัน": { en: "My Duty History", zh: "我的值班记录" },
    "เช็คชื่อนักเรียน / ปพ.5": { en: "Student Attendance / PP.5", zh: "学生考勤 / PP.5" },
    "เช็คชื่อโฮมรูม": { en: "Homeroom Attendance", zh: "班主任考勤" },
    "เช็คชื่อรายวิชา": { en: "Subject Attendance", zh: "学科考勤" },
    "คุณลักษณะฯ (ปพ.5)": { en: "Desirable Traits (PP.5)", zh: "品德评估 (PP.5)" },
    "อ่าน คิดวิเคราะห์ เขียน": { en: "Reading, Analysis & Writing", zh: "阅读分析与写作" },
    "สมรรถนะสำคัญ": { en: "Key Competencies", zh: "核心素养评估" },
    "ความคิดเห็นนักเรียน": { en: "Student Comments", zh: "学生评语" },
    "กรอกคะแนนเก็บ–คะแนนสอบ": { en: "Enter Formative & Exam Scores", zh: "录入平时与考试成绩" },
    "สร้างข้อสอบ & คลังข้อสอบครู": { en: "Create & Manage Teacher Exams", zh: "创建与管理教师题库" },
    "ส่งงานที่ได้รับมอบหมาย": { en: "Submit Assigned Tasks", zh: "提交分配任务" },
    "ยื่นใบลาออนไลน์": { en: "Submit Leave Request", zh: "在线提交请假" },
    "ส่งแผนการสอน (นิเทศฯ)": { en: "Submit Lesson Plan (Supervision)", zh: "提交教学计划 (督导)" },
    "ประเมินพัฒนาการปฐมวัย": { en: "Kindergarten Development", zh: "幼儿发展评估" },
    "ประวัติส่วนตัวของฉัน": { en: "My Personal Profile", zh: "我的个人档案" },
    "ตารางสอน & จัดตารางอัตโนมัติ": { en: "Timetable & Auto-Schedule", zh: "课程表与自动排课" },
    "จัดครูสอนแทน (ครูว่างในคาบ)": { en: "Substitute Teacher Finder", zh: "代课教师安排" },
    "สรุปคุณภาพตารางสอน": { en: "Timetable Quality Report", zh: "排课质量报告" },
    "ห้องสอบนักเรียน": { en: "Student Exam Room", zh: "学生考场" },
    "จำนวนนักเรียนแยกตามห้องเรียน": { en: "Students by Classroom", zh: "各班级学生人数" },
    "ห้องเรียนที่เข้าห้องพยาบาลสูงสุด": { en: "Top Infirmary Visits by Room", zh: "各班级校医室就诊排行" },
    "บุคลากรในสถานศึกษา": { en: "School Personnel", zh: "全校教职工" },
    "ครูและเจ้าหน้าที่สถานศึกษา": { en: "School Teachers & Staff", zh: "学校教师与工作人员" },
    "ชุดข้อสอบ & วิชาการ": { en: "Exams & Academics", zh: "试卷与教务" },
    "งานดูแลนักเรียน & เวร": { en: "Student Care & Duty", zh: "学生护理与值班" },
    "สวัสดี": { en: "Hello", zh: "您好" },
    "กลุ่มงาน / ฝ่าย:": { en: "Department:", zh: "部门 / 科室：" },
    "ทุกกลุ่มงาน / ฝ่าย": { en: "All Departments", zh: "所有部门" },
    "เตือนล่วงหน้า 3 เดือน": { en: "3-Month Alert", zh: "提前3个月提醒" },
    "เตือนล่วงหน้า 6 เดือน": { en: "6-Month Alert", zh: "提前6个月提醒" },
    "ส่งออก Excel": { en: "Export Excel", zh: "导出 Excel" },
    "สร้างชุดข้อสอบใหม่": { en: "Create New Exam", zh: "新建试卷" },
    "นำเข้าไฟล์กู้คืน (.json)": { en: "Import Backup (.json)", zh: "导入备份 (.json)" },
    "คลังข้อสอบหลักของคุณ": { en: "Your Exam Bank", zh: "您的主试卷库" },
    "ภาระงานของฉันและส่งงานที่มอบหมาย": { en: "My Assigned Tasks & Submissions", zh: "我的任务与提交" },
    "ระบบบริหารจัดการฐานข้อมูลครูและรับสมัครงาน": { en: "HR & Recruitment Management System", zh: "教职工档案与招聘管理系统" },
    "รีเฟรชสถิติ": { en: "Refresh Stats", zh: "刷新统计" },
    "หน้าแรกเลือกโหมด": { en: "Mode Selection Home", zh: "模式选择首页" },
    "ตารางสอนของฉัน": { en: "My Timetable", zh: "我的课程表" },
    "ตั้งค่าข้อมูลกลางสถานศึกษา": { en: "Central School Settings", zh: "学校中央基础设置" },
    "ปีการศึกษา & ผู้บริหารลงนาม": { en: "Academic Year & Signatories", zh: "学年与签字领导" },
    "ห้องเรียน & ครูประจำชั้น": { en: "Classrooms & Homeroom Teachers", zh: "班级与班主任" },
    "บันทึกกิจกรรมระบบ (Log)": { en: "System Activity Log", zh: "系统操作日志 (Log)" },
    "บันทึกกิจกรรมระบบส่วนกลาง (Central Activity Log)": { en: "Central Activity Log", zh: "中央系统操作日志" },
    "บันทึกกิจกรรมระบบ (Activity Log 90 วัน)": { en: "System Activity Log (90 Days)", zh: "系统操作日志（90天）" },
    "ซิงค์ระบบเก่า (GAS)": { en: "Sync Legacy (GAS)", zh: "同步旧系统 (GAS)" },
    "ครูและบุคลากรทางการศึกษา": { en: "Teachers & Educational Staff", zh: "教师与教育工作者" },
    "เวลามาตรฐานประเทศไทย (กรมอุทกศาสตร์ กองทัพเรือ)": { en: "Thailand Standard Time (RTN Hydrographic Dept.)", zh: "泰国标准时间（海军水文局）" },
    "เปิด/ปิดแถบเมนู": { en: "Toggle Sidebar", zh: "展开/收起菜单栏" },
    "สลับโหมดมืด/สว่าง": { en: "Toggle Dark/Light Mode", zh: "切换深色/浅色模式" },
    "แจ้งเตือนระบบเจ้าหน้าที่": { en: "Staff Notifications", zh: "教职工系统通知" },
    "รีโหลดหน้านี้": { en: "Reload Page", zh: "刷新当前页面" },
    "เมนูระบบงาน": { en: "System Menu", zh: "系统菜单" },
    "ตราโรงเรียนสีตบุตรบำรุง": { en: "Sitabutr Bamrung School Crest", zh: "诗达布班隆学校校徽" },
    "จุดสแกนใบหน้า (PC AIO)": { en: "Face Scan Terminal (PC AIO)", zh: "人脸识别终端 (PC AIO)" },
    "กำหนดวันทำงาน & เวลา": { en: "Workdays & Shift Settings", zh: "工作日与考勤时间设置" },
    "รายงานสแกนหน้า (ครู/บุคลากร)": { en: "Attendance Report (Staff)", zh: "人脸考勤报表（教职工）" },
    "รายงานสแกนหน้า (ครูและบุคลากร)": { en: "Attendance Report (Teachers & Staff)", zh: "人脸考勤报表（教师与职工）" },
    "รายงานสแกนหน้า (นักเรียน)": { en: "Attendance Report (Students)", zh: "人脸考勤报表（学生）" },
    "ลงทะเบียนใบหน้า": { en: "Face Enrollment", zh: "人脸注册" },
    "นำเข้า / แก้ไขหลักสูตร": { en: "Import / Edit Curriculum", zh: "导入 / 编辑课程" },
    "จัดการหลักสูตรทั้งหมด": { en: "Manage All Curriculums", zh: "管理全部课程" },
    "กำหนดหลักสูตรนักเรียน": { en: "Assign Student Curriculum", zh: "分配学生课程" },
    "แผงข้อมูลระบบหลักสูตร": { en: "Curriculum System Dashboard", zh: "课程管理系统面板" },
    "จำนวนหลักสูตรแยกตามระดับชั้นเรียน": { en: "Curriculums by Grade Level", zh: "各年级课程数量" },
    "บัญชีเรียกชื่อ": { en: "Student Roll Call", zh: "学生点名册" },
    "รายงาน ปพ.1": { en: "PP.1 Transcript", zh: "PP.1 成绩单" },
    "รายงาน ปพ.5": { en: "PP.5 Grade Book", zh: "PP.5 教学记录" },
    "รายงาน ปพ.6": { en: "PP.6 Report Card", zh: "PP.6 成绩报告卡" },
    "แจ้งเตือนงานของฉัน (เฉพาะรหัสครู)": { en: "My Notifications (Teacher ID Only)", zh: "我的通知（仅限本人教师编号）" },
    "ยังไม่มีการแจ้งเตือนสำหรับรหัสประจำตัวของท่าน": { en: "No notifications for your Staff ID yet.", zh: "暂无与您编号相关的通知。" },
    "เปิดรับแจ้งเตือนบนมือถือเครื่องนี้ (PWA Push)": { en: "Enable Mobile Push Alerts (PWA)", zh: "开启手机推送通知 (PWA)" },
    "เปิดรับแจ้งเตือน PWA Push บนเครื่องนี้แล้ว (ค้างล็อกอินจนกว่าจะออกจากระบบ)": { en: "PWA Push Alerts enabled on this device.", zh: "本设备已开启 PWA 推送通知。" },
    "เปิดรับแจ้งเตือน PWA Push บนเครื่องนี้แล้ว": { en: "PWA Push Alerts enabled on this device.", zh: "本设备已开启 PWA 推送通知。" },
    "แจ้งเตือนสำหรับผู้ปกครอง": { en: "Parent Notifications", zh: "家长通知" },
    "ทดสอบส่งแจ้งเตือนเข้าเครื่องนี้": { en: "Send Test Alert to This Device", zh: "向此设备发送测试通知" },
    "ยังไม่มีการแจ้งเตือน": { en: "No notifications yet.", zh: "暂无通知。" },
    "ภาพรวม": { en: "Overview", zh: "总览" },
    "ผลการเรียน ปพ.6": { en: "Grades (PP.6)", zh: "成绩单 (PP.6)" },
    "ผลการเรียน (ปพ.6)": { en: "Academic Grades (PP.6)", zh: "学习成绩 (PP.6)" },
    "กระเป๋าเงิน": { en: "Wallet", zh: "电子钱包" },
    "ตารางเรียน": { en: "Timetable", zh: "课程表" },
    "ข่าวประชาสัมพันธ์": { en: "Announcements", zh: "学校公告" },
    "ข่าวประชาสัมพันธ์โรงเรียน": { en: "School Announcements", zh: "学校公告" },
    "ยื่นคำร้องเอกสาร": { en: "Document Requests", zh: "申请证明文件" },
    "ยื่นคำร้องขอเอกสาร (ปพ.1 / ปพ.7)": { en: "Request Documents (PP.1 / PP.7)", zh: "申请证明文件 (PP.1 / PP.7)" },
    "ปพ.7 (ใบรับรองการเป็นนักเรียน)": { en: "PP.7 (Enrollment Certificate)", zh: "PP.7（在读证明）" },
    "ปพ.1 (ระเบียนแสดงผลการเรียน)": { en: "PP.1 (Academic Transcript)", zh: "PP.1（成绩证明）" },
    "วัตถุประสงค์ในการนำไปใช้": { en: "Purpose of request", zh: "申请用途" },
    "ส่งคำร้องขอเอกสาร": { en: "Submit Document Request", zh: "提交文件申请" },
    "ประวัติคำร้อง:": { en: "Request History:", zh: "申请记录：" },
    "ยังไม่มีคำร้อง": { en: "No document requests yet.", zh: "暂无申请记录。" },
    "ชื่อ-สกุลนักเรียน": { en: "Student Name", zh: "学生姓名" },
    "ระดับชั้น / ห้อง": { en: "Grade / Room", zh: "年级 / 班级" },
    "ยอดเงินคงเหลือ (Smart Card)": { en: "Wallet Balance (Smart Card)", zh: "校园卡余额" },
    "รายการเช็คชื่อล่าสุด": { en: "Recent Attendance", zh: "近期考勤记录" },
    "ข้อมูลบัตรประจำตัวและบัญชี": { en: "ID Card & Account Info", zh: "校园卡与账户信息" },
    "ยังไม่มีข้อมูลผลการเรียนในภาคเรียนนี้": { en: "No grade records for this term yet.", zh: "本学期暂无成绩记录。" },
    "กระเป๋าเงิน Smart Wallet": { en: "Smart Wallet", zh: "智能电子钱包" },
    "ประวัติรายการล่าสุด": { en: "Recent Transactions", zh: "最近交易记录" },
    "ยังไม่มีรายการเคลื่อนไหว": { en: "No transactions yet.", zh: "暂无交易记录。" },
    "ยังไม่มีประกาศในขณะนี้": { en: "No announcements at this time.", zh: "暂无公告。" },
    "วิธีตั้งค่าให้แจ้งเตือนเข้าทุกโหมด (iOS / Android)": { en: "How to receive alerts in all phone modes (iOS / Android)", zh: "手机全模式接收通知设置说明 (iOS / Android)" },
    "สัดส่วนนักเรียนแยกตามระดับชั้น": { en: "Students by Education Level", zh: "各学段学生比例" },
    "บุคลากรภายในโรงเรียน (ไม่รวมหน่วยงานนอก)": { en: "Internal School Staff", zh: "校内教职工（不含外部机构）" },
    "คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ": { en: "Support Staff (Maintenance / Kitchen / Driver)", zh: "后勤人员（保洁 / 食堂 / 司机）" },
    "เตรียมอนุบาล": { en: "Pre-Kindergarten", zh: "托班" },
    "อนุบาล": { en: "Kindergarten", zh: "幼儿园" },
    "ประถมศึกษา": { en: "Primary", zh: "小学" },
    "มัธยมศึกษา": { en: "Secondary", zh: "中学" },
    "รายงานครูและบุคลากร": { en: "Staff Report", zh: "教职工报表" },
    "รายงานนักเรียน": { en: "Student Report", zh: "学生报表" },
    "ประวัติการลงเวลา & ออกรายงาน (PDF / Excel)": { en: "Attendance History & Reports (PDF / Excel)", zh: "考勤历史与报表导出 (PDF / Excel)" },
    "ประวัติการสแกนหน้า & ออกรายงาน (แยกครูและนักเรียน)": { en: "Face Scan History & Reports (Staff / Students)", zh: "人脸识别记录与报表（师生分离）" },
    "กลับหน้าสแกนใบหน้า": { en: "Back to Face Terminal", zh: "返回人脸识别终端" },
    "ครูและบุคลากร (Personnel)": { en: "Teachers & Staff (Personnel)", zh: "教师与教职工" },
    "นักเรียน (Students)": { en: "Students", zh: "学生" },
    "รายการสแกนทั้งหมด": { en: "Total Scans", zh: "总刷脸次数" },
    "ตรงเวลา / ปกติ": { en: "On Time / Normal", zh: "准时 / 正常" },
    "มาสาย": { en: "Late", zh: "迟到" },
    "ออกก่อน / OT": { en: "Early Out / OT", zh: "早退 / 加班" },
    "ค้นหาประวัติ": { en: "Search History", zh: "查询记录" },
    "จัดตารางอัตโนมัติ": { en: "Auto-Schedule", zh: "自动排课" },
    "เพิ่มวิชา": { en: "Add Subject", zh: "添加课程" },
    "แถบวิชา (ลากวาง)": { en: "Subject Palette", zh: "课程拖拽栏" },
    "ดึงรายวิชาจากหลักสูตรกลาง": { en: "Sync Curriculum Subjects", zh: "从中央课程同步科目" },
    "เทมเพลต Excel": { en: "Excel Template", zh: "Excel 模板" },
    "นำเข้า Excel": { en: "Import Excel", zh: "导入 Excel" },
    "ตั้งค่าคาบเวลา": { en: "Period Settings", zh: "节次时间设置" },
    "พิมพ์หน้านี้": { en: "Print Current", zh: "打印当前页" },
    "พิมพ์ทั้งหมด": { en: "Print All", zh: "打印全部" },
    "ล้างตาราง": { en: "Clear Schedule", zh: "清空课表" },
    "ระบบจัดตารางสอน": { en: "Timetable Management System", zh: "智能排课系统" },
    "ขั้นตอนการจัดตารางสอนและวิธีจัดตารางอัจฉริยะ": { en: "Timetable Workflow & Smart Scheduling Guide", zh: "排课流程与智能排课指南" },
    "รีเฟรช": { en: "Refresh", zh: "刷新" },
    "พิมพ์รายงาน A4": { en: "Print A4 Report", zh: "打印 A4 报表" },
    "ทุกระดับชั้น (All Levels)": { en: "All Education Levels", zh: "所有学段" },
    "ตารางเรียนรายห้อง": { en: "Classroom Timetable", zh: "班级课程表" },
    "ตารางสอนรายครู": { en: "Teacher Timetable", zh: "教师任课表" },
    "บันทึกข้อมูลกลางสถานศึกษา (ซิงค์ทุกระบบ)": { en: "Save Central Settings (Sync All Systems)", zh: "保存学校中央设置（全系统同步）" },
    "บันทึกครูประจำชั้นทั้งหมด": { en: "Save All Homeroom Teachers", zh: "保存全部班主任" },
    "ตั้งค่าข้อมูลกลางสถานศึกษา (ปีการศึกษา, วันหยุด & ผู้บริหารลงนาม)": { en: "Central School Settings (Academic Year, Holidays & Signatories)", zh: "学校中央设置（学年、假期与签字领导）" },
    "รหัส / ชื่อชุดข้อสอบ": { en: "Exam ID / Title", zh: "试卷编号 / 名称" },
    "รายวิชา & ห้องที่เปิดสอบ": { en: "Subject & Target Rooms", zh: "科目与考试班级" },
    "ประเภท / เวลา": { en: "Type / Duration", zh: "类型 / 时长" },
    "จำนวนข้อ": { en: "Questions", zh: "题数" },
    "แถบจัดการเครื่องมือ": { en: "Actions", zh: "操作管理" },
    "ในคลังส่วนตัว": { en: "Personal Bank", zh: "个人题库" },
    "ปลายภาค": { en: "Final Exam", zh: "期末考试" },
    "กลางภาค": { en: "Midterm Exam", zh: "期中考试" },
    "Unified Digital Workspace • ปีการศึกษา 2569": { en: "Unified Digital Workspace • Academic Year 2026", zh: "统一数字化校园工作平台 • 2026 学年" },
    "เชื่อมต่อระบบงานวิชาการ กิจการนักเรียน บุคลากร พยาบาล และสวัสดิการ เข้าสู่ฐานข้อมูลกลางแบบเรียลไทม์ ปลอดภัยด้วยระบบยืนยันตัวตนและสิทธิ์ RBAC": { en: "Connecting academics, student affairs, HR, infirmary, and welfare to a single real-time central database secured with authentication and RBAC.", zh: "将教务、学生事务、人事、校医室与福利系统实时接入统一中央数据库，采用身份认证与 RBAC 权限保护。" },
    "สถานะระบบ: พร้อมใช้งานออนไลน์ (Supabase Cloud + SSL)": { en: "System Status: Online & Ready (Supabase Cloud + SSL)", zh: "系统状态：在线运行正常 (Supabase Cloud + SSL)" },
    "เข้าใช้งานสำหรับนักเรียน (ห้องสอบออนไลน์ / เลือกตั้งสภานักเรียน)": { en: "Student Access (Online Exam Room / Student Council Election)", zh: "学生登录入口（在线考场 / 学生会选举）" },
    "สมัครเรียนใหม่ (ผู้ปกครอง)": { en: "New Student Admission (Parents)", zh: "新生入学报名（家长）" },
    "สมัครงานบุคลากร (ภายนอก)": { en: "Staff Recruitment (External)", zh: "教职工招聘报名（外部）" },
    "Administrator": { en: "Administrator", zh: "系统管理员" },
    "Staff ID": { en: "Staff ID", zh: "教职工编号" },
    "Phone Number": { en: "Phone Number", zh: "手机号码" },
    "บันทึกประวัติการใช้งาน การเพิ่ม/แก้ไข/ลบข้อมูล และระบุชื่อผู้ทำกิจกรรมทุกระบบ — เก็บข้อมูลย้อนหลังสูงสุด 90 วัน": { en: "Tracks usage history, create/update/delete actions, and actor names across all systems — retained up to 90 days.", zh: "记录所有系统的使用历史、增删改操作及操作人姓名——最长保留 90 天。" },
    "กิจกรรมที่พบ (สูงสุด 90 วัน)": { en: "Matching Activities (Max 90 Days)", zh: "匹配活动数（最多 90 天）" },
    "กิจกรรมวันนี้": { en: "Today's Activities", zh: "今日活动数" },
    "ผู้ทำกิจกรรม (คน)": { en: "Active Users", zh: "操作人数" },
    "แก้ไขสำคัญ / ลบ / สิทธิ์": { en: "Critical Edits / Deletes / RBAC", zh: "关键修改 / 删除 / 权限变更" },
    "ช่วงเวลาย้อนหลัง:": { en: "Time Range:", zh: "时间范围：" },
    "วันนี้": { en: "Today", zh: "今天" },
    "7 วัน": { en: "7 Days", zh: "7 天" },
    "30 วัน": { en: "30 Days", zh: "30 天" },
    "สูงสุด 90 วัน": { en: "Max 90 Days", zh: "最多 90 天" },
    "ค้นหารหัสบุคลากร, ชื่อ-สกุล, กิจกรรม, รายละเอียด...": { en: "Search Staff ID, name, action, details...", zh: "搜索教职工编号、姓名、操作、详情..." },
    "ทุกระบบงาน (All Systems)": { en: "All Systems", zh: "所有系统" },
    "Portal / ยืนยันตัวตน / RBAC": { en: "Portal / Auth / RBAC", zh: "门户 / 身份认证 / 权限管理" },
    "ทุกประเภทกิจกรรม": { en: "All Activity Types", zh: "所有操作类型" },
    "เข้า/ออกระบบ": { en: "Sign In / Sign Out", zh: "登录 / 退出" },
    "เพิ่ม / บันทึกใหม่": { en: "Create / New Record", zh: "新增 / 保存" },
    "แก้ไข / อนุมัติ / ซิงค์": { en: "Update / Approve / Sync", zh: "修改 / 审批 / 同步" },
    "ลบ / ยกเลิก": { en: "Delete / Cancel", zh: "删除 / 取消" },
    "วัน-เวลา": { en: "Date & Time", zh: "日期与时间" },
    "ผู้ทำกิจกรรม (รหัส / ชื่อ / ตำแหน่ง)": { en: "Actor (ID / Name / Position)", zh: "操作人（编号 / 姓名 / 职位）" },
    "ระบบงาน": { en: "System", zh: "所属系统" },
    "กิจกรรม": { en: "Action", zh: "操作类型" },
    "รายละเอียด": { en: "Details", zh: "详细内容" },
    "ดูข้อมูล": { en: "View", zh: "查看" },
    "จุดสแกนบัตรและสแกนใบหน้า (Real-Time Scan Terminal)": { en: "Card & Face Scan Terminal (Real-Time)", zh: "刷卡与人脸识别终端（实时考勤）" },
    "จุดสแกนใบหน้า & แตะบัตร 13.56 MHz (Kiosk Terminal)": { en: "Face Scan & 13.56 MHz Card Reader (Kiosk Terminal)", zh: "人脸识别与 13.56 MHz 刷卡终端" },
    "ระบบตัวอ่านบัตรและกล้องสแกนทำงานเบื้องหลังอัตโนมัติ (Real-Time Background Engine)": { en: "Card reader and face camera run automatically in the background (Real-Time Engine)", zh: "读卡器与人脸识别摄像头在后台自动实时运行" },
    "กำลังค้นหากล้อง...": { en: "Detecting cameras...", zh: "正在检测摄像头..." },
    "เปิดกล้องสแกนใบหน้า": { en: "Start Face Camera", zh: "开启人脸识别摄像头" },
    "กระจกเงา: เปิด": { en: "Mirror: ON", zh: "镜像：开启" },
    "กระจกเงา: ปิด": { en: "Mirror: OFF", zh: "镜像：关闭" },
    "ขยายเต็มจอ": { en: "Fullscreen", zh: "全屏显示" },
    "คัดลอกลิงก์เครื่องสแกน": { en: "Copy Kiosk Link", zh: "复制终端链接" },
    "โหมดพักหน้าจอประหยัดพลังงาน (Smart Eco Kiosk) • เดินเข้าหน้ากล้องหรือแตะเพื่อสแกน": { en: "Smart Eco Kiosk Screensaver • Step in front of camera or tap to scan", zh: "智能节能待机模式 • 走近摄像头或轻触屏幕即可刷脸" },
    "พร้อมเชื่อมต่อกล้อง PC All-in-One / Webcam แบบ Inline (HTTPS)": { en: "Ready to connect PC All-in-One / Webcam inline (HTTPS)", zh: "已就绪：支持一体机 / 网络摄像头直连 (HTTPS)" },
    "กดปุ่ม \"เปิดกล้องสแกนใบหน้า\" ด้านบน หรือเลือกอุปกรณ์กล้องที่ต้องการ (ซิงค์รูปทำบัตรอัตโนมัติ)": { en: "Click \"Start Face Camera\" above or select a camera device (auto-synced with ID Card photos)", zh: "点击上方“开启人脸识别摄像头”或选择摄像头设备（自动同步证件照）" },
    "ประวัติการสแกนลงเวลาล่าสุด (Real-Time Audit Logs)": { en: "Recent Attendance Scan Logs (Real-Time)", zh: "最新刷脸考勤记录（实时日志）" },
    "ค้นหาชื่อ / รหัส ในรายการวันนี้...": { en: "Search name / ID in today's logs...", zh: "在今日记录中搜索姓名 / 编号..." },
    "จุดสแกนใบหน้า": { en: "Face Scan Terminal", zh: "人脸识别终端" },
    "วัน/เดือน/ปี เวลาสแกน": { en: "Scan Date & Time", zh: "刷脸日期与时间" },
    "รหัสนักเรียน/บุคลากร": { en: "Student / Staff ID", zh: "学生 / 教职工编号" },
    "ชื่อ - นามสกุล": { en: "Full Name", zh: "姓名" },
    "ชั้นเรียน/ตำแหน่ง": { en: "Class / Position", zh: "班级 / 职位" },
    "ช่องทางสแกน": { en: "Scan Channel", zh: "识别方式" },
    "สถานะการเข้างาน": { en: "Attendance Status", zh: "考勤状态" },
    "ยังไม่มีข้อมูลการสแกนในรอบปัจจุบัน (แตะบัตรหรือสแกนหน้าเพื่อเริ่มต้น)": { en: "No scan records in this session yet (tap card or scan face to begin).", zh: "当前时段暂无刷脸记录（请刷卡或刷脸开始）" },
    // Portal Sidebar, Sub-menus, RBAC, PWA & Central Sync
    "กลับหน้าหลัก": { en: "Back to Home", zh: "返回首页" },
    "กำลังโหลด...": { en: "Loading...", zh: "正在加载..." },
    "กำลังโหลดข้อมูล...": { en: "Loading data...", zh: "正在加载数据..." },
    "กำลังโหลดสถานะ...": { en: "Loading status...", zh: "正在加载状态..." },
    "กำลังโหลดการตั้งค่า...": { en: "Loading settings...", zh: "正在加载设置..." },
    "กำลังประมวลผล...": { en: "Processing...", zh: "正在处理..." },
    "กำลังประมวลผลข้อมูล...": { en: "Processing data...", zh: "正在处理数据..." },
    "ตรวจแผนการสอน": { en: "Review Lesson Plans", zh: "审核教学计划" },
    "มอบหมายงานใหม่": { en: "Assign New Task", zh: "分配新任务" },
    "จองนัดหมายการนิเทศ": { en: "Book Supervision", zh: "预约督导时间" },
    "บันทึกผลการประเมิน": { en: "Record Evaluation", zh: "录入评估结果" },
    "จัดการและติดตามงาน": { en: "Manage & Track Tasks", zh: "管理与跟踪任务" },
    "ตรวจเช็คยอด / บัตร": { en: "Check Balance / Card", zh: "查询余额 / 校园卡" },
    "ประวัติการบันทึกเวร": { en: "Duty Log History", zh: "值班记录历史" },
    "พิมพ์รายงานห้องเรียน": { en: "Print Classroom Report", zh: "打印班级报表" },
    "นำเข้า QR": { en: "Import QR", zh: "导入二维码" },
    "ปิดทั้งหมด": { en: "Close All", zh: "全部关闭" },
    "เปิดทั้งหมด": { en: "Open All", zh: "全部展开" },
    "ล้างคำค้นหา": { en: "Clear Search", zh: "清除搜索" },
    "คูหาลงคะแนน": { en: "Voting Booth", zh: "投票箱" },
    "คูหาลงคะแนนเลือกตั้ง": { en: "Election Voting Booth", zh: "选举投票站" },
    "+ เพิ่มเมนู": { en: "+ Add Menu", zh: "+ 添加菜单" },
    "แชร์ (Share)": { en: "Share", zh: "分享" },
    "รายงานร้านค้า": { en: "Shop Reports", zh: "商店报表" },
    "ผู้จัดการระบบ": { en: "System Manager", zh: "系统经理" },
    "ใบสมัครงานใหม่": { en: "New Job Applications", zh: "新应聘申请" },
    "ฟอร์มสมัครเรียน": { en: "Admission Form", zh: "入学申请表" },
    "รายงานการส่งงาน": { en: "Task Submission Report", zh: "任务提交报表" },
    "แดชบอร์ดบุคลากร": { en: "Personnel Dashboard", zh: "人事仪表板" },
    "ผู้จัดการระบบลา": { en: "Leave Manager", zh: "请假管理员" },
    "แดชบอร์ดร้านค้า": { en: "Shop Dashboard", zh: "商店仪表板" },
    "ชื่อเมนูที่แสดง": { en: "Display Menu Name", zh: "菜单显示名称" },
    "จัดการผู้ประเมิน": { en: "Manage Evaluators", zh: "管理评估人员" },
    "ระบบลางานออนไลน์": { en: "Online Leave System", zh: "在线请假系统" },
    "ระบบขอลางานออนไลน์": { en: "Online Leave Request System", zh: "在线请假申请系统" },
    "เติมเงินเข้าบัตร": { en: "Top Up Card", zh: "校园卡充值" },
    "โอนเงิน / หักยอด": { en: "Transfer / Deduct", zh: "转账 / 扣款" },
    "ค้นหาชื่อเมนู...": { en: "Search menu name...", zh: "搜索菜单名称..." },
    "สิทธิ์เฉพาะบุคคล": { en: "Individual Permissions", zh: "个人专属权限" },
    "แผงควบคุมการนิเทศ": { en: "Supervision Dashboard", zh: "教学督导面板" },
    "แผงควบคุมหลักสูตร": { en: "Curriculum Dashboard", zh: "课程管理面板" },
    "ระบบข้อมูลบุคลากร": { en: "Personnel Information", zh: "教职工档案系统" },
    "ขายหน้าร้าน (POS)": { en: "Point of Sale (POS)", zh: "前台收银 (POS)" },
    "อนุมัติ / รับรองผล": { en: "Approve / Certify", zh: "审批 / 认证结果" },
    "รายงานสรุปการนิเทศ": { en: "Supervision Summary", zh: "督导总结报告" },
    "ระบบทำบัตรประจำตัว": { en: "ID Card System", zh: "证件卡制作系统" },
    "แดชบอร์ด & ผลคะแนน": { en: "Dashboard & Results", zh: "仪表板与投票结果" },
    "รายงานเวรประจำเดือน": { en: "Monthly Duty Report", zh: "每月值班报表" },
    "รายชื่อตามห้องเรียน": { en: "Roster by Classroom", zh: "按班级查看花名册" },
    "แผงควบคุม & ประวัติ": { en: "Dashboard & History", zh: "控制面板与历史记录" },
    "จัดการรายชื่อบุคลากร": { en: "Manage Staff Directory", zh: "管理教职工名录" },
    "ไม่รวมหน่วยงานภายนอก": { en: "Excluding external agencies", zh: "不含外部机构" },
    "ควบคุมรับสมัครภายนอก": { en: "External Recruitment Control", zh: "外部招聘控制" },
    "ทะเบียนเมนูอัตโนมัติ": { en: "Auto Menu Registry", zh: "自动菜单注册表" },
    "ระบบลงทะเบียนนักเรียน": { en: "Student Registration", zh: "学生注册系统" },
    "ระบบบันทึกเวรประจำวัน": { en: "Daily Duty Log System", zh: "每日值班记录系统" },
    "จัดการใบสมัคร & สถิติ": { en: "Applications & Stats", zh: "申请管理与统计" },
    "จัดการร้านค้า & สต็อก": { en: "Shop & Inventory", zh: "商店与库存管理" },
    "รายชื่อนักเรียนตามห้อง": { en: "Students by Classroom", zh: "各班级学生名单" },
    "รหัสเมนู (เช่น sports)": { en: "Menu ID (e.g. sports)", zh: "菜单编号（例如 sports）" },
    "ระบบเติมเงินบัตรประจำตัว": { en: "ID Card Top-up System", zh: "校园卡充值系统" },
    "ผู้มีสิทธิ์อ่าน (Viewer)": { en: "Read-Only (Viewer)", zh: "只读权限 (Viewer)" },
    "แสดงหรือซ่อนเบอร์โทรศัพท์": { en: "Show or hide phone number", zh: "显示或隐藏手机号码" },
    "ระบบลางาน (อนุมัติ/จัดการ)": { en: "Leave Management (Approve)", zh: "请假管理（审批/处理）" },
    "ระบบประชาสัมพันธ์ผู้ปกครอง": { en: "Parent Communications", zh: "家校宣传与通知" },
    "ระบบร้านค้าสวัสดิการ (POS)": { en: "Welfare Store (POS)", zh: "校园福利商店 (POS)" },
    "กดติดตั้งแอปลงเครื่องทันที": { en: "Install App Now", zh: "立即安装应用到设备" },
    "จัดการผู้สมัคร & ผลคะแนน": { en: "Candidates & Results", zh: "候选人与投票结果" },
    "ระบบเข้างาน (ตั้งค่า/รายงาน)": { en: "Staff Attendance (Settings/Reports)", zh: "考勤系统（设置/报表）" },
    "ซิงค์ข้อมูลจากระบบเก่า (GAS)": { en: "Sync Legacy System (GAS)", zh: "同步旧系统数据 (GAS)" },
    "ซิงค์จาก Google Sheets ทันที": { en: "Sync from Google Sheets Now", zh: "立即从 Google Sheets 同步" },
    "ห้องพยาบาล • เวร • มอบหมายงาน": { en: "Infirmary • Duty • Tasks", zh: "校医室 • 值班 • 任务分配" },
    "ผู้ดูแลระบบหลัก (System Admin)": { en: "System Administrator", zh: "系统总管理员 (System Admin)" },
    "ระบบทำบัตรประจำตัวนักเรียนและครู": { en: "Student & Teacher ID Card System", zh: "师生证件卡制作系统" },
    "บันทึกเวรประจำวัน (ประวัติ/รายงาน)": { en: "Daily Duty Log (History/Reports)", zh: "每日值班记录（历史/报表）" },
    "กำหนดสิทธิ์เฉพาะบุคคล & ควบคุมระบบ": { en: "Individual Permissions & System Control", zh: "个人权限设置与系统控制" },
    "เส้นทางไฟล์ (./apps/.../index.html)": { en: "File path (./apps/.../index.html)", zh: "文件路径 (./apps/.../index.html)" },
    "อุปกรณ์นี้รองรับการติดตั้งอัตโนมัติ": { en: "This device supports auto-install", zh: "此设备支持自动安装" },
    "วิธีติดตั้งแอป Sitabutr Portal (PWA)": { en: "How to Install Sitabutr Portal (PWA)", zh: "如何安装 Sitabutr Portal 应用 (PWA)" },
    "แจ้งเตือนการสแกนเข้า-ออกงาน (PWA Push)": { en: "Check-in/out Push Alerts (PWA)", zh: "考勤打卡推送通知 (PWA Push)" },
    "ค้นหาชื่อหรือรหัสบุคลากร (เช่น SB020)...": { en: "Search staff name or ID (e.g. SB020)...", zh: "搜索教职工姓名或编号（例如 SB020）..." },
    "3. คอมพิวเตอร์ PC / Mac (Chrome / Edge):": { en: "3. PC / Mac (Chrome / Edge):", zh: "3. 电脑 PC / Mac (Chrome / Edge)：" },
    "\"เพิ่มลงในหน้าจอหลัก\"": { en: "\"Add to Home Screen\"", zh: "“添加到主屏幕”" },
    "\"ติดตั้งแอป\" (Install App)": { en: "\"Install App\"", zh: "“安装应用” (Install App)" },
    "\"เพิ่มไปยังหน้าจอโฮม\" (Add to Home Screen)": { en: "\"Add to Home Screen\"", zh: "“添加到主屏幕”" },
    "กดเมนู 3 จุดมุมขวาบน แล้วเลือก": { en: "Tap the 3-dot menu at top right, then select", zh: "点击右上角三点菜单，然后选择" },
    "รูปสี่เหลี่ยมมีลูกศรชี้ขึ้นด้านล่าง แล้วเลือก": { en: "the Share icon (square with upward arrow), then select", zh: "底部分享图标（带向上箭头的方框），然后选择" },
    "กดไอคอนรูปหน้าจอมีลูกศรที่ด้านขวาของช่อง URL แล้วกด": { en: "Click the Install icon on the right of the URL bar, then click", zh: "点击地址栏右侧的安装图标，然后点击" },
    "ซิงค์ข้อมูลทางเดียวจากระบบเก่า (GAS → Supabase)": { en: "One-way Sync from Legacy GAS → Supabase", zh: "从旧系统单向同步 (GAS → Supabase)" },
    "ซิงค์อัตโนมัติทุก 15 นาที (ขณะเปิดหน้าเว็บ Admin)": { en: "Auto-sync every 15 mins (while Admin is open)", zh: "每 15 分钟自动同步（管理员页面打开时）" },
    "ระบบจะดึงรายการเมนูหลักและเมนูย่อยจากฐานข้อมูลโดยตรง หากมีการพัฒนาเมนูใหม่สามารถกดซิงค์จากไฟล์ทะเบียนกลางหรือเพิ่มรายการใหม่ด้านล่างได้ทันที": {
      en: "Menus and sub-menus are loaded directly from the central database. New modules can be synced from the registry or added below.",
      zh: "主菜单与子菜单直接从中央数据库加载。开发新模块后可从注册表同步或在下方添加。"
    },
    "ควบคุมการเปิด-ปิดและรหัสผ่านเข้าฟอร์มรับสมัครภายนอก (ป้องกันนักเรียนเข้ามากรอกเล่น)": {
      en: "Control open/close status and access password for external recruitment forms.",
      zh: "控制外部招聘报名表的开关状态与访问密码（防止无关人员误填）。"
    },
    "โหมดอ่านอย่างเดียว (Zero-Touch GAS): ไม่แก้ไขโค้ดหรือข้อมูลใน GAS เดิม ซิงค์ข้อมูลเฉพาะทางเดียวเข้าสู่ฐานข้อมูลใหม่": {
      en: "Read-Only Mode (Zero-Touch GAS): Never modifies legacy GAS code or data; one-way sync into Supabase.",
      zh: "只读模式 (Zero-Touch GAS)：不修改原 GAS 代码与数据，仅单向同步至新数据库。"
    },
    // My Timetable & Audit Log
    "รีเฟรชสด": { en: "Live Refresh", zh: "实时刷新" },
    "พิมพ์ตารางสอน (A4 แนวนอน)": { en: "Print Timetable (A4 Landscape)", zh: "打印课程表（A4 横向）" },
    "กำลังระบุตัวตนครูผู้สอน...": { en: "Identifying teacher...", zh: "正在识别教师身份..." },
    "สรุปรายวิชาและภาระงานสอนของฉัน": { en: "My Subjects & Teaching Load Summary", zh: "我的课程与教学工作量汇总" },
    "กำลังดึงตารางสอนล่าสุดจากฐานข้อมูลกลาง...": { en: "Loading latest timetable from central database...", zh: "正在从中央数据库获取最新课表..." },
    "ยังไม่มีรายวิชาในตารางสอนของท่านสำหรับภาคเรียนนี้": { en: "No subjects scheduled for you in this semester yet.", zh: "本学期暂未安排您的任课记录。" },
    "คาบ / สัปดาห์": { en: "Periods / Week", zh: "节 / 周" },
    "ปีการศึกษา -": { en: "Academic Year -", zh: "学年 -" },
    "กำลังโหลดบันทึกกิจกรรมระบบ...": { en: "Loading system activity logs...", zh: "正在加载系统操作日志..." },
    "ตั้งแต่วันที่ (ย้อนหลังไม่เกิน 90 วัน)": { en: "From Date (Max 90 days back)", zh: "起始日期（最多回溯 90 天）" },
    "บันทึกกิจกรรมระบบส่วนกลาง (Activity Log 90 วัน) - โรงเรียนสีตบุตรบำรุง": {
      en: "Central System Activity Log (90 Days) — Sitabutr Bamrung School",
      zh: "中央系统操作日志（90天）— 诗达布班隆学校"
    },
    "รับสมัครนักเรียนใหม่": { en: "New Student Admission", zh: "新生入学报名" },
    "สร้างบัตรประจำตัว": { en: "ID Card Generation", zh: "校园卡制作" },
    "เช็คชื่อ / คะแนน / ปพ.5": { en: "Attendance / Scores / PP.5", zh: "考勤 / 成绩 / PP.5" },
    "นิเทศการสอน": { en: "Teaching Supervision", zh: "教学督导" },
    "ฝ่ายบุคลากร": { en: "HR & Personnel", zh: "人事部门" },
    "ใบรายชื่อ": { en: "Student Roster", zh: "学生花名册" },
    "ระบบลา": { en: "Leave System", zh: "请假系统" },
    "ถึงวันที่": { en: "To Date", zh: "至日期" },
    // Common UI Labels & Buttons across all 27 pages
    "ปิดหน้าต่าง": { en: "Close Window", zh: "关闭窗口" },
    "บันทึกข้อมูล": { en: "Save Data", zh: "保存数据" },
    "บันทึกการแก้ไข": { en: "Save Changes", zh: "保存修改" },
    "ล้างลายเซ็น": { en: "Clear Signature", zh: "清除签名" },
    "ชื่อ-นามสกุล": { en: "Full Name", zh: "姓名" },
    "ชื่อ-สกุล": { en: "Full Name", zh: "姓名" },
    "รหัสนักเรียน": { en: "Student ID", zh: "学号" },
    "รหัสวิชา": { en: "Subject Code", zh: "课程代码" },
    "ชื่อวิชา": { en: "Subject Name", zh: "课程名称" },
    "ครูผู้สอน": { en: "Teacher", zh: "任课教师" },
    "ห้องเรียน": { en: "Classroom", zh: "班级" },
    "ระดับชั้น": { en: "Grade Level", zh: "年级" },
    "-- เลือกระดับชั้น --": { en: "-- Select Grade Level --", zh: "-- 请选择年级 --" },
    "ปีการศึกษา": { en: "Academic Year", zh: "学年" },
    "ปีการศึกษา (พ.ศ.)": { en: "Academic Year (B.E.)", zh: "学年 (佛历)" },
    "ภาคเรียน": { en: "Semester", zh: "学期" },
    "ข้อความแจ้งเตือน": { en: "Notification", zh: "通知消息" },
    "คำแนะนำเลื่อนชั้น": { en: "Promotion Advice", zh: "升学建议" },
    "ระบบเลือกตั้งสภานักเรียน": { en: "Student Council Election", zh: "学生会选举系统" },
    "ตำแหน่ง / ฝ่าย": { en: "Position / Department", zh: "职位 / 部门" },
    "วว/ดด/ปปปป": { en: "DD/MM/YYYY", zh: "日/月/年" },
    "ผู้อำนวยการ": { en: "School Director", zh: "校长" },
    "รองผู้อำนวยการ": { en: "Deputy Director", zh: "副校长" },
    "หัวหน้างานบุคคล": { en: "Head of HR", zh: "人事主任" },
    "ผู้บริหาร": { en: "Executives", zh: "校领导" },
    "ผู้ปกครอง": { en: "Parent / Guardian", zh: "家长" },
    "กรอกคะแนน": { en: "Enter Scores", zh: "录入成绩" },
    "ดูรายงาน": { en: "View Report", zh: "查看报表" },
    "ผลการตรวจ": { en: "Inspection Result", zh: "检查结果" },
    "เอกสารแนบ": { en: "Attachments", zh: "附件" },
    "ความสำคัญ": { en: "Priority", zh: "优先级" },
    "ด่วนที่สุด": { en: "Urgent", zh: "非常紧急" },
    "ไม่อนุมัติ": { en: "Rejected", zh: "未批准" },
    "ทุกห้องเรียน": { en: "All Classrooms", zh: "所有班级" },
    "ทุกระดับชั้น": { en: "All Grade Levels", zh: "所有年级" },
    "อายุ (ปี)": { en: "Age (Yrs)", zh: "年龄（岁）" },
    "นามสกุล *": { en: "Last Name *", zh: "姓氏 *" },
    "กลุ่มสาระ": { en: "Subject Group", zh: "学科组" },
    "ชั้น/ห้อง": { en: "Grade / Room", zh: "年级 / 班级" },
    "ติ๊กถูก": { en: "Checkmark", zh: "勾选" },
    "ผู้รับผิดชอบ": { en: "Person in Charge", zh: "负责人" },
    "ลบรูป": { en: "Remove Photo", zh: "删除照片" },
    "ปิดเมนู": { en: "Close Menu", zh: "关闭菜单" },
    "รหัสผ่าน (Password)": { en: "Password", zh: "密码" },
    "ครู/บุคลากร": { en: "Teachers / Staff", zh: "教师 / 教职工" },
    "คะแนนโหวต": { en: "Votes", zh: "得票数" },
    "ลงคะแนน": { en: "Vote", zh: "投票" },
    "ภาคเรียน / ปีการศึกษา": { en: "Semester / Academic Year", zh: "学期 / 学年" },
    "ระดับชั้น / ห้องเรียน": { en: "Grade / Classroom", zh: "年级 / 班级" },
    "ขอลากิจ": { en: "Personal Leave", zh: "事假" },
    "ขอลาป่วย": { en: "Sick Leave", zh: "病假" },
    "เลือกวัน...": { en: "Select date...", zh: "选择日期..." },
    "ประเภทการลา": { en: "Leave Type", zh: "请假类型" },
    "เพิ่มวันหยุด": { en: "Add Holiday", zh: "添加节假日" },
    "อาคาร / ห้อง": { en: "Building / Room", zh: "教学楼 / 教室" },
    "ชื่อสถานศึกษา": { en: "School Name", zh: "学校名称" },
    "ภาคเรียนปัจจุบัน": { en: "Current Semester", zh: "当前学期" },
    "หลักสูตรประจำห้อง": { en: "Classroom Curriculum", zh: "班级课程" },
    "วันเปิดภาคเรียนที่ 1": { en: "Semester 1 Start Date", zh: "第 1 学期开学日期" },
    "วันปิดภาคเรียนที่ 1": { en: "Semester 1 End Date", zh: "第 1 学期放假日期" },
    "วันปิดภาคเรียนที่ 2": { en: "Semester 2 End Date", zh: "第 2 学期放假日期" },
    "ระบุชื่อ-สกุล": { en: "Enter full name", zh: "请输入姓名" },
    "เช่น นาย...": { en: "e.g. Mr./Ms....", zh: "例如 张..." },
    "สถานะเอกสาร": { en: "Document Status", zh: "文档状态" },
    "กลับหน้าแรก": { en: "Back to Home", zh: "返回首页" },
    "รหัสบุคลากร": { en: "Staff ID", zh: "教职工编号" },
    "รหัสพนักงาน": { en: "Employee ID", zh: "员工编号" },
    "ผู้ดูแลระบบ": { en: "Administrator", zh: "管理员" },
    "จัดการเอกสาร": { en: "Manage Documents", zh: "管理文档" },
    "นักเรียนใหม่": { en: "New Students", zh: "新生" },
    "นักเรียนเก่า": { en: "Returning Students", zh: "老生" },
    "ล้างแบบฟอร์ม": { en: "Clear Form", zh: "清空表单" },
    "ล้างการค้นหา": { en: "Clear Search", zh: "清除搜索" },
    "กรุ๊ปเลือด": { en: "Blood Type", zh: "血型" },
    "ชื่อจริง *": { en: "First Name *", zh: "名字 *" },
    "คณิตศาสตร์": { en: "Mathematics", zh: "数学" },
    "วิทยาศาสตร์": { en: "Science", zh: "科学" },
    "สังคมศึกษา": { en: "Social Studies", zh: "社会学" },
    "การงานอาชีพ": { en: "Career & Technology", zh: "职业与技术" },
    "สุขศึกษาและพลศึกษา": { en: "Health & Physical Education", zh: "健康与体育" },
    "ภาษาอังกฤษ": { en: "English", zh: "英语" },
    "ภาษาจีน": { en: "Chinese (Simplified)", zh: "简体中文" },
    "เปิดแท็บใหม่": { en: "Open in New Tab", zh: "在新标签页打开" },
    "เอกสารครบถ้วน": { en: "Documents Complete", zh: "材料齐全" },
    "แจ้งเตือนระบบ": { en: "System Alert", zh: "系统通知" },
    "ภาษาต่างประเทศ": { en: "Foreign Languages", zh: "外语" },
    "หมายเหตุสำคัญ:": { en: "Important Note:", zh: "重要说明：" },
    "เลขบัตรประชาชน": { en: "National ID Number", zh: "身份证号码" },
    "ระดับความสำคัญ": { en: "Priority Level", zh: "优先级别" },
    "ย้อนกลับหน้าแรก": { en: "Back to Home", zh: "返回首页" },
    "รายชื่อนักเรียน": { en: "Student Roster", zh: "学生名单" },
    "ระบบบริหารจัดการ": { en: "Management System", zh: "管理系统" },
    "ปีการศึกษาล่าสุด": { en: "Latest Academic Year", zh: "最新学年" },
    "แบบฟอร์มผู้ปกครอง": { en: "Parent Form", zh: "家长表单" },
    "ร้านอาหารโรงเรียน": { en: "School Canteen", zh: "学校食堂" },
    "แสดง/ซ่อนรหัสผ่าน": { en: "Show/Hide Password", zh: "显示/隐藏密码" },
    "คำแนะนำการใช้งาน:": { en: "Usage Guide:", zh: "使用说明：" },
    "ยืนยันการทำรายการ": { en: "Confirm Transaction", zh: "确认操作" },
    "กำลังเตรียมระบบ...": { en: "Preparing system...", zh: "正在准备系统..." },
    "ผู้อำนวยการโรงเรียน": { en: "School Director", zh: "校长" },
    "ค้นหาและพิมพ์รายงาน": { en: "Search & Print Reports", zh: "搜索与打印报表" },
    "ชั้นเรียน / ตำแหน่ง": { en: "Class / Position", zh: "班级 / 职位" },
    "อนุมัติให้รับเข้าเรียน": { en: "Approve Admission", zh: "批准入学" },
    "คุณลักษณะอันพึงประสงค์": { en: "Desirable Characteristics", zh: "优良品德特征" },
    "วิทยาศาสตร์และเทคโนโลยี": { en: "Science & Technology", zh: "科学与技术" },
    "กำลังโหลดตัวอย่างเอกสาร...": { en: "Loading document preview...", zh: "正在加载文档预览..." },
    "กรอกรหัสผ่านเพื่อเข้าใช้งาน": { en: "Enter password to access", zh: "请输入密码以访问" },
    "ความคิดเห็นเกี่ยวกับนักเรียน": { en: "Comments on Student", zh: "学生评价意见" },
    "กำลังโหลดข้อมูลจากฐานข้อมูลกลาง...": { en: "Loading data from central database...", zh: "正在从中央数据库加载数据..." },
    "โรงเรียนสีตบุตรบำรุง • ฝ่ายกิจการนักเรียน": { en: "Sitabutr Bamrung School • Student Affairs", zh: "诗达布班隆学校 • 学生事务部" },
    // Portal Shell, Topbar, Drawer & System Control
    "การแจ้งเตือนของเจ้าหน้าที่": { en: "Staff Notifications", zh: "教职工通知" },
    "โหมดมืด / โหมดสว่าง": { en: "Dark / Light Mode", zh: "深色 / 浅色模式" },
    "เข้าสู่ระบบสำเร็จ:": { en: "Sign in successful:", zh: "登录成功：" },
    "ระบบร้านค้าสวัสดิการ": { en: "Welfare Store System", zh: "校园福利商店系统" },
    "จุดสแกนบัตร (Kiosk Terminal)": { en: "Card Scan Terminal (Kiosk)", zh: "刷卡终端 (Kiosk)" },
    "ประวัติการลงเวลา": { en: "Attendance History", zh: "考勤历史记录" },
    "กำหนดวันทำงาน & เวลาเข้าออก": { en: "Workdays & Shift Settings", zh: "工作日与考勤时间设置" },
    "ลงทะเบียนใบหน้านักเรียน": { en: "Student Face Enrollment", zh: "学生人脸注册" },
    "ระบบเข้างาน - โรงเรียนสีตบุตรบำรุง": { en: "Staff Attendance — Sitabutr Bamrung School", zh: "教职工考勤系统 — 诗达布班隆学校" },
    "ตารางสอนของฉัน — โรงเรียนสีตบุตรบำรุง": { en: "My Timetable — Sitabutr Bamrung School", zh: "我的课程表 — 诗达布班隆学校" },
    "ระบบบันทึกเวรประจำวัน - โรงเรียนสีตบุตรบำรุง": { en: "Daily Duty Log — Sitabutr Bamrung School", zh: "每日值班记录 — 诗达布班隆学校" },
    "ระบบเช็คชื่อนักเรียน - โรงเรียนสีตบุตรบำรุง": { en: "Student Attendance — Sitabutr Bamrung School", zh: "学生考勤系统 — 诗达布班隆学校" },
    "ระบบกรอกคะแนน - โรงเรียนสีตบุตรบำรุง": { en: "Grade Entry — Sitabutr Bamrung School", zh: "成绩录入系统 — 诗达布班隆学校" },
    "ระบบมอบหมายงาน - โรงเรียนสีตบุตรบำรุง": { en: "Task Assignment — Sitabutr Bamrung School", zh: "任务分配系统 — 诗达布班隆学校" },
    "ระบบประชาสัมพันธ์ - โรงเรียนสีตบุตรบำรุง": { en: "Public Relations — Sitabutr Bamrung School", zh: "校园公告系统 — 诗达布班隆学校" },
    "ระบบออกบัตรประจำตัวนักเรียนและครู - โรงเรียนสีตบุตรบำรุง": { en: "ID Card Studio — Sitabutr Bamrung School", zh: "校园卡制作系统 — 诗达布班隆学校" },
    "ระบบบริหารจัดการกระเป๋าเงินนักเรียน - โรงเรียนสีตบุตรบำรุง": { en: "Student Wallet Management — Sitabutr Bamrung School", zh: "学生钱包管理系统 — 诗达布班隆学校" },
    "ระบบบริหารจัดการฐานข้อมูลครูและรับสมัครงาน - โรงเรียนสีตบุตรบำรุง": { en: "HR & Recruitment — Sitabutr Bamrung School", zh: "人事与招聘系统 — 诗达布班隆学校" },
    "ระบบบริหารจัดการการนิเทศการสอนออนไลน์ - โรงเรียนสีตบุตรบำรุง": { en: "Teaching Supervision — Sitabutr Bamrung School", zh: "在线教学督导系统 — 诗达布班隆学校" },
    "ระบบสมุดบันทึกพัฒนาการนักเรียนปฐมวัย - โรงเรียนสีตบุตรบำรุง": { en: "Kindergarten Development — Sitabutr Bamrung School", zh: "幼儿发展评估系统 — 诗达布班隆学校" },
    "ระบบนำเข้าและจัดการโครงสร้างหลักสูตร": { en: "Curriculum Management System", zh: "课程结构管理系统" },
    "ระบบรายชื่อนักเรียน": { en: "Student Roster System", zh: "学生花名册系统" },
    "ใบสมัครเข้าเรียน - โรงเรียนสีตบุตรบำรุง": { en: "Admission Form — Sitabutr Bamrung School", zh: "入学申请表 — 诗达布班隆学校" },
    "โรงเรียนสีตบุตรบำรุง - ระบบห้องพยาบาล & ภาวะโภชนาการ": { en: "Infirmary & Nutrition — Sitabutr Bamrung School", zh: "校医室与营养健康 — 诗达布班隆学校" },
    // Duty Log, Attendance, Grades, Tasks, Leave, Supervision, Kindergarten, HR, Schedule, PR, ID Card, Topup, Welfare, Election
    "ระบบบันทึกเวลาปฏิบัติหน้าที่เวรประจำวัน": { en: "Daily Duty Check-in System", zh: "每日值班考勤打卡系统" },
    "ข้อควรรู้การบันทึกเวลาเวรประจำวัน": { en: "Daily Duty Check-in Guidelines", zh: "每日值班打卡须知" },
    "กรุณาอ่านทำความเข้าใจก่อนบันทึกลงเวร": { en: "Please read carefully before checking in for duty", zh: "值班签到前请仔细阅读" },
    "รับทราบและเข้าใจข้อกำหนด (เข้าสู่การบันทึกเวร)": { en: "I Understand (Proceed to Duty Check-in)", zh: "我已阅读并理解（进入值班签到）" },
    "บันทึกลงเวร": { en: "Check In Duty", zh: "值班签到" },
    "เปิดบันทึก": { en: "Open", zh: "开放签到" },
    "แผงควบคุมระบบเช็คชื่อ": { en: "Attendance Control Panel", zh: "考勤控制面板" },
    "หน้าแรก (เลือกโหมด)": { en: "Home (Select Mode)", zh: "首页（选择模式）" },
    "กรุณาเลือกโหมดการเช็คชื่อเข้าเรียน": { en: "Please select an attendance mode", zh: "请选择考勤模式" },
    "เช็คชื่อนักเรียนช่วงเช้า (รองรับการตั้งค่าวันหยุดประจำห้อง)": { en: "Morning homeroom roll call (supports room holiday settings)", zh: "晨间班主任点名（支持班级节假日设置）" },
    "บันทึกชื่อวิชา คาบเรียนที่สอน และพิมพ์รายงานประจำวัน/รายงานสะสมปีการศึกษา": { en: "Record subject, teaching period, and print daily/yearly reports", zh: "记录课程与节次，并打印每日/学年汇总报表" },
    "เลือกวิชาและห้องเรียน": { en: "Select Subject & Classroom", zh: "选择科目与班级" },
    "-- เลือกห้องเรียน --": { en: "-- Select Classroom --", zh: "-- 请选择班级 --" },
    "-- เลือกวิชา --": { en: "-- Select Subject --", zh: "-- 请选择科目 --" },
    "ประเภทวิชา": { en: "Subject Type", zh: "科目类型" },
    "พื้นฐาน (60:40)": { en: "Core (60:40)", zh: "必修基础课 (60:40)" },
    "เพิ่มเติม (70:30)": { en: "Elective (70:30)", zh: "选修拓展课 (70:30)" },
    "แสดงทุกห้อง/วิชาในโรงเรียน": { en: "Show all rooms/subjects in school", zh: "显示全校所有班级/科目" },
    "โหลดตาราง": { en: "Load Table", zh: "加载成绩表" },
    "เชื่อมต่อ Real-time": { en: "Real-time Connected", zh: "实时同步已连接" },
    "ภาระงานของฉัน / ส่งงาน": { en: "My Tasks / Submit Work", zh: "我的任务 / 提交作业" },
    "ระบบติดตามการส่งงาน Real-time": { en: "Real-time Task Submission Tracker", zh: "实时任务提交跟踪系统" },
    "วิเคราะห์ข้อมูลแบบ Real-time": { en: "Real-time Analytics", zh: "实时数据分析" },
    "รีเฟรชข้อมูลวิเคราะห์": { en: "Refresh Analytics", zh: "刷新分析数据" },
    "จัดการงานทั้งหมด": { en: "Manage All Tasks", zh: "管理全部任务" },
    "ยังส่งไม่ครบ": { en: "Incomplete", zh: "未交齐" },
    "ส่งครบแล้ว": { en: "All Submitted", zh: "已全部提交" },
    "รอดำเนินการ / กำลังทำ": { en: "Pending / In Progress", zh: "待处理 / 进行中" },
    "ส่งงานแล้ว / เสร็จสมบูรณ์": { en: "Submitted / Completed", zh: "已提交 / 已完成" },
    "รอดำเนินการ": { en: "Pending", zh: "待处理" },
    "กำลังดำเนินการ": { en: "In Progress", zh: "进行中" },
    "ส่งงานแล้ว": { en: "Submitted", zh: "已提交" },
    "เสร็จสมบูรณ์": { en: "Completed", zh: "已完成" },
    "ส่งงาน / รายงานผล": { en: "Submit / Report", zh: "提交 / 汇报" },
    "หมดเวลาส่ง": { en: "Overdue", zh: "已截止" },
    "รายการใบลาที่รอการพิจารณา": { en: "Pending Leave Requests", zh: "待审批请假列表" },
    "รอการพิจารณา": { en: "Pending Review", zh: "待审批" },
    "สถิติการลางาน": { en: "Leave Statistics", zh: "请假统计" },
    "ระบบพิมพ์เอกสาร": { en: "Document Printing", zh: "文档打印" },
    "ฟอร์มขอลางานออนไลน์": { en: "Online Leave Request Form", zh: "在线请假申请表" },
    "ตั้งแต่วันที่": { en: "From Date", zh: "开始日期" },
    "จำนวน (วัน)": { en: "Duration (Days)", zh: "请假天数" },
    "เหตุผลการลา / สถานที่ปฏิบัติงาน": { en: "Reason / Work Location", zh: "请假事由 / 外出地点" },
    "ที่อยู่ที่ติดต่อได้ระหว่างลา": { en: "Contact Address During Leave", zh: "请假期间联系地址" },
    "เบอร์โทรศัพท์ติดต่อ": { en: "Contact Phone", zh: "联系电话" },
    "วันที่จะกลับมาทำงาน": { en: "Return to Work Date", zh: "返岗日期" },
    "ลายมือชื่อผู้ขอลา": { en: "Applicant Signature", zh: "申请人签名" },
    "ยืนยันการส่งคำขอ": { en: "Submit Request", zh: "确认提交申请" },
    "ติดตามสถานะ": { en: "Track Status", zh: "跟踪审批状态" },
    "ระบบบริหารจัดการการนิเทศการสอนออนไลน์": { en: "Online Teaching Supervision System", zh: "在线教学督导管理系统" },
    "ขั้นตอนการใช้งาน": { en: "How to Use", zh: "使用步骤" },
    "งานทั้งหมดในระบบ": { en: "Total Tasks", zh: "系统总任务" },
    "รอประเมิน / รออนุมัติ": { en: "Pending Evaluation / Approval", zh: "待评估 / 待审批" },
    "เสร็จสิ้นสมบูรณ์": { en: "Completed", zh: "已全部完成" },
    "ส่งแผนการสอนใหม่": { en: "Submit New Lesson Plan", zh: "提交新教案" },
    "อนุมัติผล (ผู้บริหาร)": { en: "Approve Results (Executive)", zh: "审批结果（校领导）" },
    "ตั้งค่าคณะกรรมการ": { en: "Committee Settings", zh: "督导委员会设置" },
    "สมุดบันทึกพัฒนาการนักเรียนปฐมวัย": { en: "Kindergarten Development Record", zh: "幼儿发展评估记录册" },
    "ประวัติการประเมิน": { en: "Evaluation History", zh: "评估历史" },
    "แสดงหน้า": { en: "Showing page", zh: "当前第" },
    "จากทั้งหมด": { en: "of", zh: "页 / 共" },
    "ระบบบริหารจัดการกระเป๋าเงินนักเรียน": { en: "Student Wallet Management System", zh: "学生钱包管理系统" },
    "เครื่องอ่าน 13.56 MHz พร้อมใช้งาน": { en: "13.56 MHz Reader Ready", zh: "13.56 MHz 读卡器已就绪" },
    "เติมเงินสด (Cash)": { en: "Cash Top-up", zh: "现金充值" },
    "โอนเงินระหว่างบัตร": { en: "Card-to-Card Transfer", zh: "卡间转账" },
    "จัดการร้านค้าในระบบ": { en: "Manage Shops", zh: "管理店铺" },
    "นำเข้า QR Code ร้านค้า": { en: "Import Shop QR Code", zh: "导入商家二维码" },
    "รายงานยอดขาย & สต็อก": { en: "Sales & Inventory Report", zh: "销售与库存报表" },
    "จุดขาย POS / แตะบัตร": { en: "POS / Card Tap", zh: "POS 收银 / 刷卡" },
    "เปิดจุดคิดเงิน POS / แตะบัตร": { en: "Open POS Checkout", zh: "打开 POS 收银台" },
    "ยืนยันตัวตนเพื่อใช้สิทธิ์": { en: "Verify Identity to Vote", zh: "验证身份以投票" },
    "จัดการผู้สมัคร": { en: "Manage Candidates", zh: "管理候选人" },
    "เปิดจอ Dashboard ดูคะแนนสด": { en: "Open Live Results Dashboard", zh: "打开实时计票大屏" },
    "ระบบพิมพ์และออกบัตรประจำตัว (CR80 300DPI)": { en: "ID Card Printing System (CR80 300DPI)", zh: "校园卡打印制作系统 (CR80 300DPI)" },
    "พลิกหน้า/หลัง (Flip)": { en: "Flip Front / Back", zh: "翻转正背面" },
    "สั่งพิมพ์บัตร (พิมพ์เดี่ยว / ยกห้อง / ทั้งหมด)": { en: "Print ID Cards (Single / Room / All)", zh: "打印校园卡（单张 / 全班 / 全部）" },
    "ดาวน์โหลดภาพ PNG บัตรใบนี้ (300 DPI)": { en: "Download PNG (300 DPI)", zh: "下载高清 PNG 卡图 (300 DPI)" },
    "ผูก / สแกน Mifare 1K UID บัตรใบนี้": { en: "Bind / Scan Mifare 1K Card UID", zh: "绑定 / 扫描 Mifare 1K 卡号" },
    "บันทึกข่าวสาร": { en: "Post Announcement", zh: "发布公告" },
    "ประวัติ & จัดการข่าวสาร": { en: "Announcement History & Manage", zh: "公告历史与管理" },
    "หัวข้อข่าวประชาสัมพันธ์": { en: "Announcement Title", zh: "公告标题" },
    "รายละเอียดเนื้อหาข่าว": { en: "Announcement Content", zh: "公告正文" },
    "บันทึกและเผยแพร่ข่าวสาร": { en: "Save & Publish", zh: "保存并发布" },
    "ตั้งค่าภาคเรียน": { en: "Semester Settings", zh: "学期设置" },
    "สถานะการเชื่อมต่อข้อมูล": { en: "Connection Status", zh: "数据连接状态" },
    "ห้องเรียนในระบบทั้งหมด": { en: "Total Classrooms", zh: "系统总班级数" },
    "หลักสูตรในระบบทั้งหมด": { en: "Total Curriculums", zh: "系统总课程数" },
    "สร้างหลักสูตรใหม่": { en: "Create New Curriculum", zh: "新建课程" },
    "ค้นหารายงาน": { en: "Search Reports", zh: "查询报表" },
    "กำลังตรวจสอบ...": { en: "Checking...", zh: "正在检查..." },
    "สถานะ: กำลังตรวจสอบ...": { en: "Status: Checking...", zh: "状态：正在检查..." },
    "ยังไม่มีการแจ้งเตือน": { en: "No notifications yet", zh: "暂无通知" },
    "การแจ้งเตือนของเจ้าหน้าที่": { en: "Staff Notifications", zh: "教职工通知" },
    "โครงสร้างหลักสูตร": { en: "Curriculum Structure", zh: "课程结构" },
    "หลักสูตรในระบบทั้งหมด": { en: "Total Curriculums", zh: "系统总课程数" },
    "ปวดท้องประจำเดือน": { en: "Menstrual Cramps", zh: "痛经" },
    "เลือดกำเดาไหล": { en: "Nosebleed", zh: "流鼻血" },
    "ปวดศีรษะ": { en: "Headache", zh: "头痛" },
    "ปวดศรีษะ": { en: "Headache", zh: "头痛" },
    "ปวดท้อง": { en: "Stomachache", zh: "腹痛" },
    "ปวดหัว": { en: "Headache", zh: "头痛" },
    "ผู้เข้ารับบริการ": { en: "Patients / Visitors", zh: "就诊人数" },
    "ตารางสอนครู โรงเรียนสีตบุตรบำรุง": { en: "Teacher Timetable — Sitabutr Bamrung School", zh: "教师课程表 — 诗达布班隆学校" },
    "ผู้อำนวยการโรงเรียนสีตบุตรบำรุง": { en: "Director of Sitabutr Bamrung School", zh: "诗达布班隆学校校长" },
    "เสริมทักษะการอ่าน": { en: "Reading Skill Practice", zh: "阅读技能训练" },
    "กิจกรรมหน้าเสาธง": { en: "Morning Assembly", zh: "升旗晨会" },
    "กิจกรรมโฮมรูม": { en: "Homeroom Activity", zh: "班主任活动" },
    "พักกลางวัน": { en: "Lunch Break", zh: "午休用餐" },
    "พักเบรก 10 นาที": { en: "10-Min Break", zh: "课间休息 10 分钟" },
    "ปัดหน้าจอซ้าย-ขวา เพื่อดูตารางสอนให้ครบทุกคาบ": { en: "Swipe left/right to view all periods", zh: "左右滑动查看全部课程节次" },
    "วัน / เวลา": { en: "Day / Time", zh: "星期 / 时间" },
    // E-Signature Modal & Slots
    "ลงลายมือชื่ออิเล็กทรอนิกส์ (E-Signature)": { en: "Electronic Signature (E-Signature)", zh: "电子签名 (E-Signature)" },
    "เซ็นลายมือชื่ออิเล็กทรอนิกส์": { en: "Sign Electronic Signature", zh: "签署电子签名" },
    "สีหมึก:": { en: "Ink Color:", zh: "墨水颜色：" },
    "น้ำเงินปากกา": { en: "Pen Blue", zh: "签字笔蓝" },
    "ดำ": { en: "Black", zh: "黑色" },
    "ย้อนกลับ": { en: "Undo", zh: "撤销" },
    "ล้าง/เซ็นใหม่": { en: "Clear / Re-sign", zh: "清除 / 重签" },
    "วาดลายเซ็นด้วยเมาส์, นิ้วมือ หรือปากกา Stylus บนหน้าจอ (บันทึกเป็น PNG พื้นหลังโปร่งใส)": { en: "Draw signature using mouse, finger, or stylus (saved as transparent PNG)", zh: "使用鼠标、手指或触控笔在屏幕上签名（保存为透明背景 PNG）" },
    "ยกเลิก": { en: "Cancel", zh: "取消" },
    "ยืนยันลายเซ็น": { en: "Confirm Signature", zh: "确认签名" },
    "ลายเซ็นอิเล็กทรอนิกส์": { en: "Electronic Signature", zh: "电子签名" },
    "ลายเซ็นจากฐานข้อมูลกลาง": { en: "Signature from Central Registry", zh: "来自中央数据库的签名" },
    "คลิกเพื่อเซ็นชื่อใหม่": { en: "Click to re-sign", zh: "点击重新签名" },
    "คลิกเพื่อเซ็นชื่อ": { en: "Click to sign", zh: "点击签名" },
    "คลิกเพื่อเซ็นผ่านหน้าจอ": { en: "Click to sign on screen", zh: "点击屏幕签名" },
    "ปิด": { en: "Close", zh: "关闭" },
    // Master Data & Signatories Registry
    "ตั้งค่าข้อมูลกลางสถานศึกษา - โรงเรียนสีตบุตรบำรุง": { en: "Central School Settings — Sitabutr Bamrung School", zh: "学校中央数据设置 — 诗达布班隆学校" },
    "ตั้งค่าข้อมูลกลางสถานศึกษา (ปีการศึกษา, วันหยุด & ผู้บริหารลงนาม)": { en: "Central School Settings (Academic Year, Holidays & Signatories)", zh: "学校中央数据设置（学年、节假日与签字领导）" },
    "ตั้งค่าเพียงจุดเดียว — ซิงค์อัตโนมัติไปยังระบบสแกนหน้า, ตารางสอน, ปพ.1/ปพ.5/ปพ.6, ระบบลา, ห้องพยาบาล, เวรประจำวัน และหลักสูตร": { en: "Single source of truth — auto-synced to Face Scan, Timetable, PP.1/5/6, Leave, Nurse, Duty Log & Curriculum", zh: "单点配置 — 自动同步至人脸考勤、课程表、成绩单、请假、医务室、值班记录与课程系统" },
    "ปีการศึกษาปัจจุบัน (พ.ศ.)": { en: "Current Academic Year (B.E.)", zh: "当前学年（佛历）" },
    "ภาคเรียนที่ 1": { en: "Semester 1", zh: "第 1 学期" },
    "ภาคเรียนที่ 2": { en: "Semester 2", zh: "第 2 学期" },
    "วันเปิดภาคเรียนที่ 2": { en: "Semester 2 Start Date", zh: "第 2 学期开学日期" },
    "ทะเบียนผู้บริหาร หัวหน้าฝ่าย และเจ้าหน้าที่ผู้ลงนามเอกสาร (ส่วนกลาง)": { en: "Central Registry of Executives, Department Heads & Signatories", zh: "校领导、部门主管及文档签字人员中央名录" },
    "เลือกชื่อจากรายชื่อบุคลากรในระบบหรือพิมพ์กำหนดเองได้ — ทุกรายงานและแบบฟอร์มราชการจะดึงชื่อและตำแหน่งจากจุดนี้โดยอัตโนมัติ (ไม่ฟิกชื่อตายตัว)": { en: "Select from staff directory or type custom name — all reports and official forms auto-pull names & titles from here", zh: "可从教职工名录选择或自定义输入 — 所有报表和公文将自动调用此处姓名与职务" },
    "บทบาทในระบบรายงาน": { en: "Role in Reports", zh: "报表角色" },
    "ชื่อ-สกุลผู้ลงนาม (พร้อมคำนำหน้า)": { en: "Signatory Full Name (with Title)", zh: "签字人姓名（含称谓）" },
    "ตำแหน่งที่แสดงใต้ลายเซ็น": { en: "Title Under Signature", zh: "签名下方职务" },
    "เซ็นผ่านหน้าจอ": { en: "Sign on Screen", zh: "屏幕签名" },
    "ปฏิทินวันหยุดกลางสถานศึกษา (ซิงค์อัตโนมัติเข้าสแกนหน้า & เช็คชื่อ)": { en: "Central School Holiday Calendar (Auto-synced to Face Scan & Attendance)", zh: "学校中央节假日日历（自动同步至人脸考勤与点名）" },
    "จัดการห้องเรียน & กำหนดครูประจำชั้น (จุดเดียวของทั้งโรงเรียน)": { en: "Manage Classrooms & Homeroom Teachers (Single School-Wide Source)", zh: "班级与班主任管理（全校统一数据源）" },
    "กำหนดครูประจำชั้นคนที่ 1–2 จากรหัสบุคลากร HR (`SBxxx`) — ซิงค์อัตโนมัติไปยังใบรายชื่อ, เช็คชื่อโฮมรูม, ตารางสอน และ ปพ.5/ปพ.6": { en: "Assign Homeroom Teachers 1–2 by HR ID (SBxxx) — auto-synced to Rosters, Homeroom Attendance, Timetable & PP.5/6", zh: "通过人事工号 (SBxxx) 指定第1–2位班主任 — 自动同步至花名册、班会点名、课表与成绩单" },
    "ครูประจำชั้นคนที่ 1 (รหัส SBxxx)": { en: "Homeroom Teacher 1 (HR ID SBxxx)", zh: "第一班主任（工号 SBxxx）" },
    "ครูประจำชั้นคนที่ 2 (รหัส SBxxx)": { en: "Homeroom Teacher 2 (HR ID SBxxx)", zh: "第二班主任（工号 SBxxx）" },
    "กำลังโหลดข้อมูลห้องเรียนและรายชื่อครู...": { en: "Loading classrooms and teacher directory...", zh: "正在加载班级与教师名单..." },
    // Portal index.html remaining items
    "เชื่อมต่อปลอดภัยด้วย Encrypted Session & RBAC": { en: "Secured with Encrypted Session & RBAC", zh: "采用加密会话与 RBAC 权限安全连接" },
    "สร้างข้อสอบ & คลังข้อสอบครู": { en: "Create Exams & Teacher Bank", zh: "创建试卷与教师题库" },
    "ตารางสอน & จัดตารางอัตโนมัติ": { en: "Timetable & Auto-Scheduler", zh: "课程表与智能排课" },
    "จัดการใบสมัคร & สถิติ": { en: "Manage Applications & Stats", zh: "报名管理与统计" },
    "แดชบอร์ด & ผลคะแนน": { en: "Dashboard & Scores", zh: "仪表板与成绩" },
    "กำหนดวันทำงาน & เวลา": { en: "Workdays & Schedule", zh: "设置工作日与时间" },
    "จัดการร้านค้า & สต็อก": { en: "Store & Inventory", zh: "商店与库存管理" },
    "แผงควบคุม & ประวัติ": { en: "Control Panel & History", zh: "控制面板与历史" },
    "รายงานสุขภาพ & การรักษา": { en: "Health & Treatment Reports", zh: "健康与就诊报表" },
    "ปีการศึกษา & ผู้บริหารลงนาม": { en: "Academic Year & Signatories", zh: "学年与签字领导" },
    "ห้องเรียน & ครูประจำชั้น": { en: "Classrooms & Homeroom", zh: "班级与班主任" },
    "ชุดข้อสอบ & วิชาการ": { en: "Exam Sets & Academics", zh: "试卷与教务" },
    "งานดูแลนักเรียน & เวร": { en: "Student Care & Duty", zh: "学生管理与值班" },
    "จำนวนนักเรียนแยกตามห้องเรียน (21 ห้อง)": { en: "Students by Classroom (21 Rooms)", zh: "各班级学生人数（21个班）" },
    "ห้องเรียนที่เข้าห้องพยาบาลสูงสุด (Top 8)": { en: "Top 8 Classrooms Visiting Nurse Room", zh: "医务室就诊人数前 8 班级" },
    "กำหนดสิทธิ์เฉพาะบุคคล & ควบคุมระบบ": { en: "Individual Permissions & System Control", zh: "个人权限设置与系统控制" },
    "จัดการผู้สมัคร & ผลคะแนน": { en: "Manage Applicants & Scores", zh: "管理考生与成绩" },
    // Dynamic Master-Data Signatory Roles & Actions
    "1. ผู้อำนวยการโรงเรียน": { en: "1. School Director", zh: "1. 校长" },
    "2. รองผู้อำนวยการฝ่ายวิชาการ": { en: "2. Deputy Director of Academic Affairs", zh: "2. 教务副校长" },
    "3. หัวหน้างานวิชาการ / นายทะเบียน": { en: "3. Head of Academic / Registrar", zh: "3. 教务主任 / 注册主任" },
    "4. เจ้าหน้าที่วิชาการ / วัดผล": { en: "4. Academic / Assessment Officer", zh: "4. 教务与评估专员" },
    "5. หัวหน้าฝ่ายบริหารงานบุคคลและงบประมาณ": { en: "5. Head of Personnel & Budget", zh: "5. 人事与预算部主任" },
    "6. หัวหน้าฝ่ายบริการกิจการนักเรียน": { en: "6. Head of Student Affairs", zh: "6. 学生事务部主任" },
    "7. หัวหน้าฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร": { en: "7. Head of General Affairs & PR", zh: "7. 行政与公共关系部主任" },
    "8. หัวหน้างานปฐมวัย": { en: "8. Head of Kindergarten", zh: "8. 幼教部主任" },
    "9. เจ้าหน้าที่ / หัวหน้างานห้องพยาบาล": { en: "9. Nurse Room Officer / Head", zh: "9. 医务室负责人" },
    "10. หัวหน้างานสวัสดิการ / การเงิน": { en: "10. Head of Welfare / Finance", zh: "10. 福利与财务主任" },
    "ยังไม่เซ็น": { en: "Not signed", zh: "未签名" },
    "เซ็นแล้ว": { en: "Signed", zh: "已签名" },
    "ล้าง": { en: "Clear", zh: "清除" },
    "เลือกจากรายชื่อหรือพิมพ์ชื่อ-สกุล...": { en: "Select from list or type full name...", zh: "从名单选择或输入姓名..." },
    "เลือกจากรายชื่อหรือพิมพ์ชื่อ-สกุล": { en: "Select from list or type full name", zh: "从名单选择或输入姓名" },
    "ยังไม่ได้กำหนดวันหยุดเพิ่มเติม": { en: "No additional holidays configured", zh: "尚未设置其他节假日" },
    "รายงานการส่งงานและไม่ส่งงาน (Submission Tracking)": { en: "Submission & Pending Tracking Report", zh: "任务提交与未提交跟踪报告" },
    "สรุปข้อมูลคนส่งงานและคนยังไม่ส่งงาน ตามรหัสงานและชื่องาน โรงเรียนสีตบุตรบำรุง": { en: "Summary of submitted & pending staff by task ID and title — Sitabutr Bamrung School", zh: "按任务编号与名称汇总已提交及未提交人员 — 诗达布班隆学校" },
    "กำลังโหลดรายงานการส่งงานตามรหัสงานและชื่องาน...": { en: "Loading submission tracking report...", zh: "正在加载任务提交跟踪报告..." },
    "ทั้งหมด (": { en: "All (", zh: "全部 (" },
    "ยังส่งไม่ครบ (": { en: "Incomplete (", zh: "未交齐 (" },
    "ส่งครบแล้ว (": { en: "Completed (", zh: "已全部提交 (" },
    "ทั้งหมด:": { en: "Total:", zh: "共：" },
    "ส่งงานแล้ว:": { en: "Submitted:", zh: "已提交：" },
    "ยังไม่ส่ง:": { en: "Pending:", zh: "未提交：" },
    "รหัสงาน:": { en: "Task ID:", zh: "任务编号：" },
    // Dynamic Tasks, PR, Election, Topup, ID-card, Supervision, Schedule Guide
    "ดูรายชื่อคนส่ง / ยังไม่ส่ง": { en: "View Submitted / Pending List", zh: "查看已交 / 未交名单" },
    "คัดลอกรายชื่อคนยังไม่ส่ง": { en: "Copy Pending List", zh: "复制未交名单" },
    "พิมพ์รายงาน": { en: "Print Report", zh: "打印报表" },
    "รายละเอียดงาน": { en: "Task Details", zh: "任务详情" },
    "ส่งครบ 100%": { en: "100% Submitted", zh: "全部已交 100%" },
    "กำหนดส่ง:": { en: "Due Date:", zh: "截止日期：" },
    "มอบหมายโดย:": { en: "Assigned by:", zh: "分配人：" },
    "รหัสงาน:": { en: "Task ID:", zh: "任务编号：" },
    "ดำเนินการสำเร็จ": { en: "Success", zh: "操作成功" },
    "ข้อมูลอัปเดตเรียบร้อยแล้ว": { en: "Data updated successfully", zh: "数据已更新" },
    "ข้อมูลระบบ": { en: "System Info", zh: "系统信息" },
    "ค้นหาตามรหัสงาน, ชื่องาน หรือผู้มอบหมาย...": { en: "Search by task ID, title, or assigner...", zh: "按任务编号、名称或分配人搜索..." },
    "ยินดีต้อนรับ": { en: "Welcome", zh: "欢迎" },
    "เข้าสู่ระบบประชาสัมพันธ์ โรงเรียนสีตบุตรบำรุง": { en: "Login to Public Relations — Sitabutr Bamrung School", zh: "登录诗达布班隆学校宣传系统" },
    "เข้าสู่ระบบสมุดบันทึกพัฒนาการนักเรียนปฐมวัย โรงเรียนสีตบุตรบำรุง": { en: "Login to Kindergarten Development Log — Sitabutr Bamrung School", zh: "登录诗达布班隆学校幼儿发展记录系统" },
    "กรองตามห้องเรียน (ชั้น/ห้อง)": { en: "Filter by Classroom (Grade/Room)", zh: "按班级筛选（年级/班）" },
    "แตะบัตร หรือ พิมพ์รหัสนักเรียน": { en: "Tap card or type student ID", zh: "刷卡或输入学号" },
    "ขั้นตอนการใช้งานระบบ": { en: "System Usage Steps", zh: "系统使用步骤" },
    "เสร็จสิ้น": { en: "Completed", zh: "已完成" },
    "ดึงรายวิชาจากหลักสูตรกลาง": { en: "Load Subjects from Central Curriculum", zh: "从中央课程加载科目" },
    // Dynamic / Split UI Tokens
    "ท่าน": { en: "staff", zh: "人" },
    "ผู้ดูแลระบบ": { en: "System Admin", zh: "系统管理员" },
    "ความสามารถของผู้เรียน:": { en: "Student Competency:", zh: "学生能力：" },
    "3 - ดี (ปฏิบัติได้ดี)": { en: "3 - Good (Performs well)", zh: "3 - 良好（表现优秀）" },
    "2 - พอใช้ (มีผู้ชี้แนะ)": { en: "2 - Fair (With guidance)", zh: "2 - 尚可（需指导）" },
    "1 - ควรส่งเสริม (ชี้แนะพิเศษ)": { en: "1 - Needs Support (Special guidance)", zh: "1 - 需加强（特别指导）" }
  };

  var PHRASE_KEYS = Object.keys(DICT).sort(function (a, b) { return b.length - a.length; });

  // Curated short UI token fallback (safe standalone/suffix-safe Thai UI terms)
  var TOKEN_DICT = {
    "ประถมศึกษาปีที่": { en: "Primary", zh: "小学" },
    "มัธยมศึกษาปีที่": { en: "Secondary", zh: "中学" },
    "กำลังโหลด": { en: "Loading", zh: "正在加载" },
    "กำลังประมวลผล": { en: "Processing", zh: "正在处理" },
    "ไม่พบข้อมูล": { en: "No data found", zh: "未找到数据" },
    "กรุณาเลือก": { en: "Please select", zh: "请选择" },
    "กรุณากรอก": { en: "Please enter", zh: "请输入" },
    "ปีการศึกษา": { en: "Academic Year", zh: "学年" },
    "ปีการศึกษา (พ.ศ.)": { en: "Academic Year (B.E.)", zh: "学年 (佛历)" },
    "ภาคเรียน": { en: "Semester", zh: "学期" },
    "ระดับชั้น": { en: "Grade Level", zh: "年级" },
    "ห้องเรียน": { en: "Classroom", zh: "班级" },
    "การจัดการ": { en: "Management", zh: "管理" },
    "แจ้งเตือน": { en: "Alert", zh: "通知" },
    "หมายเหตุ": { en: "Note", zh: "备注" },
    "ตำแหน่ง": { en: "Position", zh: "职位" },
    "ทั้งหมด": { en: "All", zh: "全部" },
    "ย้อนกลับ": { en: "Back", zh: "返回" },
    "ก่อนหน้า": { en: "Previous", zh: "上一页" },
    "ถัดไป": { en: "Next", zh: "下一页" },
    "ยกเลิก": { en: "Cancel", zh: "取消" },
    "ตกลง": { en: "OK", zh: "确定" },
    "ยืนยัน": { en: "Confirm", zh: "确认" },
    "สถานะ": { en: "Status", zh: "状态" },
    "จัดการ": { en: "Manage", zh: "管理" },
    "รายงาน": { en: "Report", zh: "报表" },
    "คัดลอก": { en: "Copy", zh: "复制" },
    "รีเซ็ต": { en: "Reset", zh: "重置" },
    "ประเมิน": { en: "Evaluate", zh: "评估" },
    "จังหวัด": { en: "Province", zh: "府/省" },
    "ทุกห้อง": { en: "All Rooms", zh: "所有班级" },
    "ชื่อเล่น": { en: "Nickname", zh: "昵称" },
    "เชื้อชาติ": { en: "Ethnicity", zh: "民族" },
    "สัญชาติ": { en: "Nationality", zh: "国籍" },
    "ศาสนา": { en: "Religion", zh: "宗教" },
    "คำนำหน้า": { en: "Title", zh: "称谓" },
    "ภาษาไทย": { en: "Thai", zh: "泰语" },
    "ผู้ใช้งาน": { en: "Users", zh: "用户" },
    "คำแนะนำ": { en: "Guide", zh: "说明" },
    "หมายเลข": { en: "Number", zh: "编号" },
    "รูปภาพ": { en: "Photo", zh: "照片" },
    "นางสาว": { en: "Ms.", zh: "女士" },
    "รายวิชา": { en: "Subject", zh: "科目" },
    "แดชบอร์ด": { en: "Dashboard", zh: "仪表板" },
    "หน้าหลัก": { en: "Home", zh: "首页" },
    "วัน-เวลา": { en: "Date & Time", zh: "日期时间" },
    "วันที่": { en: "Date", zh: "日期" },
    "เลขที่": { en: "No.", zh: "座号" },
    "ลำดับ": { en: "No.", zh: "序号" },
    "รหัส": { en: "ID", zh: "编号" },
    "ปกติ": { en: "Normal", zh: "正常" },
    "วิกฤต": { en: "Critical", zh: "紧急" },
    "ประเภท": { en: "Type", zh: "类型" },
    "อนุบาล": { en: "Kindergarten", zh: "幼儿园" },
    "ประถม": { en: "Primary", zh: "小学" },
    "มัธยม": { en: "Secondary", zh: "中学" },
    "ลาออก": { en: "Resigned / Withdrawn", zh: "离职 / 退学" },
    "หย่าร้าง": { en: "Divorced", zh: "离异" },
    "หม้าย": { en: "Widowed", zh: "丧偶" },
    "ศิลปะ": { en: "Arts", zh: "艺术" },
    "เวลา": { en: "Time", zh: "时间" },
    "เดือน": { en: "Month", zh: "月份" },
    "เลือก": { en: "Select", zh: "选择" },
    "กดปุ่ม": { en: "Click", zh: "点击" },
    "วิชา": { en: "Subject", zh: "科目" },
    "ห้อง": { en: "Room", zh: "教室" },
    "เพศ": { en: "Gender", zh: "性别" },
    "ชาย": { en: "Male", zh: "男" },
    "หญิง": { en: "Female", zh: "女" },
    "อื่นๆ": { en: "Other", zh: "其他" },
    "นาย": { en: "Mr.", zh: "先生" },
    "นาง": { en: "Mrs.", zh: "女士" },
    "หรือ": { en: "or", zh: "或" },
    "และ": { en: "and", zh: "和" },
    "เบอร์": { en: "No.", zh: "号" },
    "กว้าง": { en: "Width", zh: "宽" },
    "สูง": { en: "Height", zh: "高" },
    "ไม่เกิน": { en: "Max", zh: "不超过" },
    "ว่าง": { en: "Free", zh: "空闲" },
    "พ.ศ.": { en: "B.E.", zh: "佛历" },
    "ในระบบ": { en: "in System", zh: "系统内" },
    "เปิดใช้งาน": { en: "Enabled", zh: "已启用" },
    "ตรวจสอบ": { en: "Review", zh: "审核" },
    "ลงชื่อ": { en: "Signed ", zh: "签名 " },
    "ประจำ": { en: "for", zh: "所属" },
    "ระบบ": { en: "System", zh: "系统" },
    "เมนู": { en: "Menus", zh: "菜单" },
    "วัน": { en: "Day", zh: "日" },
    "คน": { en: "people", zh: "人" }
  };
  var TOKEN_KEYS = Object.keys(TOKEN_DICT).sort(function (a, b) { return b.length - a.length; });

  var CACHE_PREFIX = "sitabutr_i18n_cache_v7_";
  var TRAD_TO_SIMP_ZH = {
    "體":"体","學":"学","國":"国","資":"资","訊":"讯","設":"设","計":"计","點":"点","擊":"击","請":"请",
    "選":"选","擇":"择","檔":"档","記":"记","錄":"录","報":"报","時":"时","醫":"医","課":"课","師":"师",
    "衛":"卫","簽":"签","號":"号","碼":"码","電":"电","話":"话","網":"网","頁":"页","統":"统","處":"处",
    "檢":"检","驗":"验","證":"证","權":"权","顯":"显","隱":"隐","編":"编","輯":"辑","儲":"储","確":"确",
    "認":"认","關":"关","閉":"闭","開":"开","啟":"启","動":"动","態":"态","際":"际","個":"个","們":"们",
    "這":"这","為":"为","與":"与","無":"无","從":"从","對":"对","於":"于","後":"后","發":"发","經":"经",
    "過":"过","進":"进","還":"还","會":"会","來":"来","裡":"里","麼":"么","書":"书","寫":"写","讀":"读",
    "說":"说","聽":"听","語":"语","問":"问","題":"题","試":"试","績":"绩","單":"单","級":"级","員":"员",
    "職":"职","樓":"楼","場":"场","館":"馆","圖":"图","實":"实","辦":"办","長":"长","結":"结","總":"总",
    "儀":"仪","曆":"历","審":"审","絕":"绝","連":"连","載":"载","傳":"传","複":"复","貼":"贴","篩":"筛",
    "詳":"详","狀":"状","類":"类","備":"备","標":"标","鏡":"镜","掃":"扫","識":"识","帳":"账","簡":"简",
    "錯":"错","敗":"败","暫":"暂","聯":"联","幫":"帮","節":"节","週":"周","圍":"围","誌":"志","蹤":"踪",
    "監":"监","護":"护","匯":"汇","預":"预","範":"范","邊":"边","蓋":"盖","據":"据","餘":"余","費":"费",
    "價":"价","優":"优","購":"购","訂":"订","評":"评","饋":"馈","議":"议","訴":"诉","郵":"邮","駕":"驾",
    "臉":"脸","紋":"纹","導":"导","線":"线","離":"离","溫":"温","濕":"湿","緊":"紧","藥":"药","診":"诊",
    "療":"疗","轉":"转","財":"财","稅":"税","獎":"奖","險":"险","調":"调","晉":"晋","懲":"惩","揚":"扬",
    "紀":"纪","規":"规","協":"协","約":"约","終":"终","續":"续","變":"变","違":"违","賠":"赔","爭":"争",
    "訟":"讼","測":"测","維":"维","運":"运","穩":"稳","靈":"灵","創":"创","專":"专","務":"务","滿":"满",
    "願":"愿","謝":"谢","歡":"欢","賀":"贺","慶":"庆","補":"补","畢":"毕","頒":"颁","談":"谈","藝":"艺",
    "賽":"赛","競":"竞","獲":"获","榮":"荣","緩":"缓","執":"执","舉":"举","訪":"访","餅":"饼","達":"达",
    "熱":"热","盤":"盘","視":"视","換":"换","縮":"缩","螢":"荧","彈":"弹","異":"异","條":"条","斷":"断",
    "瀏":"浏","裝":"装","機":"机","腦":"脑","攝":"摄","麥":"麦","鍵":"键","觸":"触","藍":"蓝","庫":"库",
    "欄":"栏","詢":"询","鎖":"锁","並":"并","遷":"迁","產":"产","雙":"双","隻":"只","數":"数","間":"间",
    "門":"门","區":"区","應":"应","該":"该","當":"当","現":"现","業":"业","義":"义","習":"习","買":"买",
    "賣":"卖","錢":"钱","銀":"银","組":"组","織":"织","構":"构","築":"筑","層":"层","屆":"届","屬":"属",
    "廣":"广","廳":"厅","廠":"厂","強":"强","歸":"归","漢":"汉","濾":"滤","濟":"济","營":"营","燈":"灯",
    "燒":"烧","愛":"爱","獨":"独","環":"环","畫":"画","盡":"尽","眾":"众","禮":"礼","稱":"称","種":"种",
    "積":"积","筆":"笔","紙":"纸","納":"纳","純":"纯","細":"细","給":"给","絲":"丝","綜":"综","綠":"绿",
    "綱":"纲","緒":"绪","練":"练","縣":"县","縱":"纵","繞":"绕","繪":"绘","繼":"继","纖":"纤","罰":"罚",
    "聰":"聪","聲":"声","肅":"肃","勝":"胜","臨":"临","興":"兴","製":"制","見":"见","覽":"览","覺":"觉",
    "觀":"观","討":"讨","讓":"让","訓":"训","講":"讲","許":"许","論":"论","詞":"词","誤":"误","諸":"诸",
    "誰":"谁","誼":"谊","謀":"谋","謂":"谓","譜":"谱","譯":"译","讚":"赞","貝":"贝","負":"负","貢":"贡",
    "貧":"贫","貨":"货","貫":"贯","責":"责","貴":"贵","貸":"贷","賞":"赏","賴":"赖","賺":"赚","贈":"赠",
    "贊":"赞","贏":"赢","趕":"赶","趨":"趋","躍":"跃","車":"车","軌":"轨","軍":"军","軟":"软","較":"较",
    "輔":"辅","輕":"轻","輛":"辆","輝":"辉","輩":"辈","輪":"轮","輸":"输","辭":"辞","遠":"远","適":"适",
    "遺":"遗","邁":"迈","邏":"逻","鄉":"乡","鄰":"邻","釋":"释","針":"针","鈔":"钞","鈕":"钮","鉛":"铅",
    "銅":"铜","銘":"铭","銷":"销","鋁":"铝","鋒":"锋","鋼":"钢","錦":"锦","錫":"锡","鍋":"锅","鍾":"钟",
    "鎮":"镇","鐵":"铁","鑑":"鉴","閃":"闪","閒":"闲","悶":"闷","閘":"闸","鬧":"闹","聞":"闻","閱":"阅",
    "闊":"阔","隊":"队","陽":"阳","陰":"阴","階":"阶","陸":"陆","陳":"陈","隨":"随","難":"难","雲":"云",
    "霧":"雾","靜":"静","響":"响","頂":"顶","項":"项","順":"顺","須":"须","頑":"顽","頓":"顿","頗":"颇",
    "領":"领","頭":"头","頻":"频","額":"额","顏":"颜","顧":"顾","風":"风","飛":"飞","飯":"饭","飲":"饮",
    "飾":"饰","飽":"饱","養":"养","馬":"马","駐":"驻","駛":"驶","騎":"骑","騙":"骗","驅":"驱","驟":"骤",
    "髮":"发","鬱":"郁","魚":"鱼","鮮":"鲜","鳥":"鸟","鳴":"鸣","雞":"鸡","鴨":"鸭","鹽":"盐","麗":"丽",
    "麵":"面","黨":"党","齊":"齐","齒":"齿","齡":"龄","龍":"龙","龜":"龟"
  };
  function toSimplifiedZh(str) {
    if (!str || typeof str !== "string") return str;
    var out = "";
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      out += TRAD_TO_SIMP_ZH[ch] || ch;
    }
    return out;
  }
  var memCache = { en: Object.create(null), zh: Object.create(null) };
  var pendingQueue = { en: new Set(), zh: new Set() };
  var inFlightSet = { en: new Set(), zh: new Set() };
  var isFlushing = { en: false, zh: false };
  var flushTimers = { en: null, zh: null };
  var isTranslatingDom = false;
  var activeObserver = null;

  function loadLocalCache(lang) {
    if (lang !== "en" && lang !== "zh") return;
    try {
      var raw = localStorage.getItem(CACHE_PREFIX + lang);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        var keys = Object.keys(parsed);
        for (var i = 0; i < keys.length; i++) {
          if (typeof parsed[keys[i]] === "string") {
            memCache[lang][keys[i]] = lang === "zh" ? toSimplifiedZh(parsed[keys[i]]) : parsed[keys[i]];
          }
        }
      }
    } catch (_e) {}
  }

  function saveLocalCache(lang) {
    if (lang !== "en" && lang !== "zh") return;
    try {
      var map = memCache[lang];
      var keys = Object.keys(map);
      if (keys.length > 4000) {
        var trimmedObj = {};
        for (var i = keys.length - 4000; i < keys.length; i++) {
          trimmedObj[keys[i]] = map[keys[i]];
        }
        memCache[lang] = trimmedObj;
        localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(trimmedObj));
      } else {
        localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(map));
      }
    } catch (_e) {}
  }

  loadLocalCache("en");
  loadLocalCache("zh");

  function getTranslateApiUrl() {
    var base = (typeof window !== "undefined" && window.SitabutrAPI && window.SitabutrAPI.SUPABASE_URL)
      ? window.SitabutrAPI.SUPABASE_URL
      : "https://gpnbwowqvbwevxcooqte.supabase.co";
    return base.replace(/\/+$/, "") + "/functions/v1/translate-api";
  }

  function shouldAutoTranslate(norm) {
    if (!norm || norm.length < 2 || norm.length > 500) return false;
    if (!/[\u0E00-\u0E7F]/.test(norm)) return false;
    // Skip Thai person names unless they look like UI labels with punctuation/numbers
    if (/^(นาย|นางสาว|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|ครู|ดร\.|ผอ\.)\s*[\u0E00-\u0E7F]+(?:\s+[\u0E00-\u0E7F]+)*$/.test(norm)) {
      return false;
    }
    // Skip bare classroom codes (e.g., อ.1/1, ป.6/2, ม.1/1, เตรียมอนุบาล/1)
    if (/^(เตรียมอนุบาล|อ\.|ป\.|ม\.)\s*\d+(?:\/\d+)?$/.test(norm)) {
      return false;
    }
    return true;
  }

  function applyResolvedTranslations(lang) {
    if (lang !== currentLang || typeof document === "undefined") return;
    if (origDocTitle) {
      document.title = translateString(origDocTitle, currentLang);
    }
    if (document.body) {
      translateNodeTree(document.body, currentLang);
    }
  }

  function flushAutoTranslate(lang) {
    if (lang !== "en" && lang !== "zh") return;
    if (typeof fetch !== "function" || isFlushing[lang]) return;
    var q = pendingQueue[lang];
    if (!q || q.size === 0) return;

    var batch = [];
    q.forEach(function (txt) {
      if (batch.length < 150 && !memCache[lang][txt] && !inFlightSet[lang].has(txt)) {
        batch.push(txt);
        inFlightSet[lang].add(txt);
      }
    });
    batch.forEach(function (txt) { q.delete(txt); });
    if (batch.length === 0) return;

    isFlushing[lang] = true;
    var apiUrl = getTranslateApiUrl();
    fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: lang, texts: batch })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        var map = (res && res.success && res.translations && typeof res.translations === "object") ? res.translations : {};
        var gotAny = false;
        for (var i = 0; i < batch.length; i++) {
          var src = batch[i];
          inFlightSet[lang].delete(src);
          if (typeof map[src] === "string" && map[src].trim()) {
            var val = map[src].trim();
            memCache[lang][src] = lang === "zh" ? toSimplifiedZh(val) : val;
            gotAny = true;
          }
        }
        if (gotAny) {
          saveLocalCache(lang);
          applyResolvedTranslations(lang);
        }
      })
      .catch(function () {
        for (var i = 0; i < batch.length; i++) {
          inFlightSet[lang].delete(batch[i]);
        }
      })
      .finally(function () {
        isFlushing[lang] = false;
        if (pendingQueue[lang].size > 0) {
          clearTimeout(flushTimers[lang]);
          flushTimers[lang] = setTimeout(function () { flushAutoTranslate(lang); }, 30);
        }
      });
  }

  function enqueueAutoTranslate(norm, lang) {
    if (lang !== "en" && lang !== "zh") return;
    if (typeof window === "undefined" || typeof fetch !== "function") return;
    if (memCache[lang][norm] || inFlightSet[lang].has(norm)) return;
    if (!shouldAutoTranslate(norm)) return;
    pendingQueue[lang].add(norm);
    if (!isFlushing[lang]) {
      clearTimeout(flushTimers[lang]);
      flushTimers[lang] = setTimeout(function () { flushAutoTranslate(lang); }, 60);
    }
  }

  function translatePattern(str, lang) {
    var s = str;
    if (lang === "en") {
      s = s.replace(/ประถมศึกษาปีที่\s*(\d+)/g, "Grade $1");
      s = s.replace(/มัธยมศึกษาปีที่\s*(\d+)/g, function (_m, n) { return "Grade " + (Number(n) + 6); });
      s = s.replace(/อนุบาล\s*(\d+)/g, "Kindergarten $1");
      s = s.replace(/หน้า\s*(\d+)\s*\/\s*(\d+)/g, "Page $1 / $2");
      s = s.replace(/คาบ\s*(\d+)/g, "Period $1");
      s = s.replace(/พ\.ศ\.\s*(\d{4})/g, "B.E. $1");
      s = s.replace(/(\d+)\s*หลัก(?!สูตร)/g, "$1 digits");
      s = s.replace(/(\d+)\s*คาบ/g, "$1 periods");
      s = s.replace(/(\d+)\s*วัน/g, "$1 days");
      s = s.replace(/(\d+)\s*บาท/g, "$1 THB");
      s = s.replace(/(\d+)\s*คะแนน/g, "$1 pts");
      s = s.replace(/(\d+)\s*ไฟล์/g, "$1 files");
      s = s.replace(/(\d+)\s*ครั้ง/g, "$1 times");
      s = s.replace(/(\d+)\s*ชั่วโมง/g, "$1 hrs");
      s = s.replace(/(\d+)\s*ชิ้น/g, "$1 pcs");
      s = s.replace(/(\d+)\s*ร้าน/g, "$1 shops");
      s = s.replace(/\((\d+)\s*ห้อง\)/g, "($1 Rooms)");
      s = s.replace(/จำนวน\s*(\d+)\s*ห้องเรียน/g, "$1 Classrooms");
      s = s.replace(/(\d+)\s*ห้องเรียน/g, "$1 Classrooms");
      s = s.replace(/(\d+)\s*ห้อง/g, "$1 Rooms");
      s = s.replace(/(\d+)\s*รายการ/g, "$1 items");
      s = s.replace(/(\d+)\s*ราย(?!ชื่อ|งาน|ละเอียด|วิชา|การ)/g, "$1 cases");
      s = s.replace(/(\d+)\s*คน/g, "$1 people");
      s = s.replace(/ทั้งหมด:\s*(\d+)\s*ท่าน/g, "Total: $1");
      s = s.replace(/ส่งงานแล้ว:\s*(\d+)\s*ท่าน/g, "Submitted: $1");
      s = s.replace(/ยังไม่ส่ง:\s*(\d+)\s*ท่าน/g, "Pending: $1");
      s = s.replace(/--\s*แสดงทุกห้องเรียน\s*\((\d+)\s*คน\)\s*--/g, "-- Show All Classrooms ($1 Students) --");
      s = s.replace(/(\d+)\s*ท่าน/g, "$1 staff");
      s = s.replace(/ทั้งหมด\s*\(\s*(\d+)\s*\)/g, "All ($1)");
      s = s.replace(/ยังส่งไม่ครบ\s*\(\s*(\d+)\s*\)/g, "Incomplete ($1)");
      s = s.replace(/ส่งครบแล้ว\s*\(\s*(\d+)\s*\)/g, "Completed ($1)");
      s = s.replace(/(\d+)\s*หลักสูตร/g, "$1 Curriculums");
      s = s.replace(/(\d+)\s*ภาระสอน/g, "$1 Teaching Loads");
      s = s.replace(/(\d+)\s*นาที/g, "$1 mins");
      s = s.replace(/(\d+)\s*วิชา/g, "$1 Subjects");
      s = s.replace(/(\d+)\s*ชุด/g, "$1 Exams");
      s = s.replace(/ปีการศึกษา\s*(\d{4})/g, "Academic Year $1");
      s = s.replace(/ภาคเรียนที่\s*(\d+)/g, "Semester $1");
      s = s.replace(/ส่งออก PDF\s*\(([^)]+)\)/g, "Export PDF ($1)");
      s = s.replace(/ส่งออก Excel\s*\(([^)]+)\)/g, "Export Excel ($1)");
      s = s.replace(/พยาบาล\s*(\d+)\s*•\s*เวร\s*(\d+)/g, "Infirmary $1 • Duty $2");
      s = s.replace(/วันจันทร์|(?<=^|\s)จันทร์(?=$|\s)/g, "Mon").replace(/วันอังคาร|(?<=^|\s)อังคาร(?=$|\s)/g, "Tue").replace(/วันพุธ|(?<=^|\s)พุธ(?=$|\s)/g, "Wed").replace(/วันพฤหัสบดี|(?<=^|\s)พฤหัสบดี(?=$|\s)/g, "Thu").replace(/วันศุกร์|(?<=^|\s)ศุกร์(?=$|\s)/g, "Fri").replace(/วันเสาร์|(?<=^|\s)เสาร์(?=$|\s)/g, "Sat").replace(/วันอาทิตย์|(?<=^|\s)อาทิตย์(?=$|\s)/g, "Sun");
      s = s.replace(/มกราคม/g, "January").replace(/กุมภาพันธ์/g, "February").replace(/มีนาคม/g, "March").replace(/เมษายน/g, "April").replace(/พฤษภาคม/g, "May").replace(/มิถุนายน/g, "June").replace(/กรกฎาคม/g, "July").replace(/สิงหาคม/g, "August").replace(/กันยายน/g, "September").replace(/ตุลาคม/g, "October").replace(/พฤศจิกายน/g, "November").replace(/ธันวาคม/g, "December");
    } else if (lang === "zh") {
      s = s.replace(/ประถมศึกษาปีที่\s*(\d+)/g, "小学 $1 年级");
      s = s.replace(/มัธยมศึกษาปีที่\s*(\d+)/g, "中学 $1 年级");
      s = s.replace(/อนุบาล\s*(\d+)/g, "幼儿园 $1 班");
      s = s.replace(/หน้า\s*(\d+)\s*\/\s*(\d+)/g, "第 $1 / $2 页");
      s = s.replace(/คาบ\s*(\d+)/g, "第 $1 节");
      s = s.replace(/พ\.ศ\.\s*(\d{4})/g, "佛历 $1 年");
      s = s.replace(/(\d+)\s*หลัก(?!สูตร)/g, "$1 位数字");
      s = s.replace(/(\d+)\s*คาบ/g, "$1 节课");
      s = s.replace(/(\d+)\s*วัน/g, "$1 天");
      s = s.replace(/(\d+)\s*บาท/g, "$1 泰铢");
      s = s.replace(/(\d+)\s*คะแนน/g, "$1 分");
      s = s.replace(/(\d+)\s*ไฟล์/g, "$1 个文件");
      s = s.replace(/(\d+)\s*ครั้ง/g, "$1 次");
      s = s.replace(/(\d+)\s*ชั่วโมง/g, "$1 小时");
      s = s.replace(/(\d+)\s*ชิ้น/g, "$1 件");
      s = s.replace(/(\d+)\s*ร้าน/g, "$1 家店铺");
      s = s.replace(/\((\d+)\s*ห้อง\)/g, "($1 个班级)");
      s = s.replace(/จำนวน\s*(\d+)\s*ห้องเรียน/g, "共 $1 个班级");
      s = s.replace(/(\d+)\s*ห้องเรียน/g, "$1 个班级");
      s = s.replace(/(\d+)\s*ห้อง/g, "$1 个班级");
      s = s.replace(/(\d+)\s*รายการ/g, "$1 条记录");
      s = s.replace(/(\d+)\s*ราย(?!ชื่อ|งาน|ละเอียด|วิชา|การ)/g, "$1 例");
      s = s.replace(/(\d+)\s*คน/g, "$1 人");
      s = s.replace(/ทั้งหมด:\s*(\d+)\s*ท่าน/g, "共：$1 人");
      s = s.replace(/ส่งงานแล้ว:\s*(\d+)\s*ท่าน/g, "已提交：$1 人");
      s = s.replace(/ยังไม่ส่ง:\s*(\d+)\s*ท่าน/g, "未提交：$1 人");
      s = s.replace(/--\s*แสดงทุกห้องเรียน\s*\((\d+)\s*คน\)\s*--/g, "-- 显示全部班级（$1 人） --");
      s = s.replace(/(\d+)\s*ท่าน/g, "$1 人");
      s = s.replace(/ทั้งหมด\s*\(\s*(\d+)\s*\)/g, "全部 ($1)");
      s = s.replace(/ยังส่งไม่ครบ\s*\(\s*(\d+)\s*\)/g, "未交齐 ($1)");
      s = s.replace(/ส่งครบแล้ว\s*\(\s*(\d+)\s*\)/g, "已全部提交 ($1)");
      s = s.replace(/(\d+)\s*หลักสูตร/g, "$1 套课程");
      s = s.replace(/(\d+)\s*ภาระสอน/g, "$1 项教学任务");
      s = s.replace(/(\d+)\s*นาที/g, "$1 分钟");
      s = s.replace(/(\d+)\s*วิชา/g, "$1 门科目");
      s = s.replace(/(\d+)\s*ชุด/g, "$1 套试卷");
      s = s.replace(/ปีการศึกษา\s*(\d{4})/g, "$1 学年");
      s = s.replace(/ภาคเรียนที่\s*(\d+)/g, "第 $1 学期");
      s = s.replace(/ส่งออก PDF\s*\(([^)]+)\)/g, "导出 PDF ($1)");
      s = s.replace(/ส่งออก Excel\s*\(([^)]+)\)/g, "导出 Excel ($1)");
      s = s.replace(/พยาบาล\s*(\d+)\s*•\s*เวร\s*(\d+)/g, "校医室 $1 • 值班 $2");
      s = s.replace(/วันจันทร์|(?<=^|\s)จันทร์(?=$|\s)/g, "星期一").replace(/วันอังคาร|(?<=^|\s)อังคาร(?=$|\s)/g, "星期二").replace(/วันพุธ|(?<=^|\s)พุธ(?=$|\s)/g, "星期三").replace(/วันพฤหัสบดี|(?<=^|\s)พฤหัสบดี(?=$|\s)/g, "星期四").replace(/วันศุกร์|(?<=^|\s)ศุกร์(?=$|\s)/g, "星期五").replace(/วันเสาร์|(?<=^|\s)เสาร์(?=$|\s)/g, "星期六").replace(/วันอาทิตย์|(?<=^|\s)อาทิตย์(?=$|\s)/g, "星期日");
      s = s.replace(/มกราคม/g, "一月").replace(/กุมภาพันธ์/g, "二月").replace(/มีนาคม/g, "三月").replace(/เมษายน/g, "四月").replace(/พฤษภาคม/g, "五月").replace(/มิถุนายน/g, "六月").replace(/กรกฎาคม/g, "七月").replace(/สิงหาคม/g, "八月").replace(/กันยายน/g, "九月").replace(/ตุลาคม/g, "十月").replace(/พฤศจิกายน/g, "十一月").replace(/ธันวาคม/g, "十二月");
    }
    return s;
  }

  var THAI_DIGITS_MAP = { "๐": "0", "๑": "1", "๒": "2", "๓": "3", "๔": "4", "๕": "5", "๖": "6", "๗": "7", "๘": "8", "๙": "9" };

  function translateStructuredPartial(str, lang) {
    var s = str;
    var isZh = lang === "zh";
    s = s.replace(/^([๐-๙]+)(\s*·\s*)/, function (_m, d, sep) {
      return d.replace(/[๐-๙]/g, function (c) { return THAI_DIGITS_MAP[c] || c; }) + sep;
    });
    s = s.replace(/รหัสงาน:\s*/g, isZh ? "任务编号：" : "Task ID: ");
    s = s.replace(/มอบหมายโดย:\s*ผู้ดูแลระบบ/g, isZh ? "分配人：系统管理员" : "Assigned by: System Admin");
    s = s.replace(/มอบหมายโดย:\s*/g, isZh ? "分配人：" : "Assigned by: ");
    s = s.replace(/เลือกผู้มอบหมายงาน:\s*/g, isZh ? "已选分配人：" : "Selected Assigner: ");
    s = s.replace(/กำหนดส่ง:\s*/g, isZh ? "截止日期：" : "Due: ");
    s = s.replace(/ครูผู้สอน:\s*/g, isZh ? "授课教师：" : "Teacher: ");
    s = s.replace(/ภาคเรียนที่\s*(\d+)\s*ปีการศึกษา\s*(\d{4})/g, isZh ? "第 $1 学期 $2 学年" : "Semester $1, Academic Year $2");
    s = s.replace(/ภาคเรียนที่\s*(\d+)\s*\/\s*(\d{4})\s*\(ปัจจุบัน\)/g, isZh ? "第 $1 学期 / $2（当前）" : "Semester $1 / $2 (Current)");
    s = s.replace(/ภาคเรียนที่\s*(\d+)\s*\/\s*(\d{4})\s*\(ย้อนหลัง\)/g, isZh ? "第 $1 学期 / $2（往期）" : "Semester $1 / $2 (Past)");
    s = s.replace(/(\d+)\/(\d{4})\s*\(ภาคเรียนที่\s*(\d+)\/(\d{4})\s*-\s*ปัจจุบัน\)/g, isZh ? "$1/$2（第 $3/$4 学期 - 当前）" : "$1/$2 (Semester $3/$4 - Current)");
    s = s.replace(/รูปแบบไทย:\s*([0-9/:\s]+?)\s*น\.\s*\(ระบบลบอัตโนมัติเมื่อหมดเวลา\)/g, isZh ? "泰历格式：$1（到期后系统自动删除）" : "Thai Format: $1 (Auto-deleted upon expiry)");
    s = s.replace(/รูปแบบไทย:\s*([0-9/:\s]+?)\s*น\./g, isZh ? "泰历格式：$1" : "Thai Format: $1");
    s = s.replace(/^ห้อง\s+([^(]+?)\s*\((\d+)\s*คน\)$/g, isZh ? "班级 $1（$2 人）" : "Room $1 ($2 students)");
    s = s.replace(/^ชั้น\s+(.+)$/g, isZh ? "班级 $1" : "Class $1");
    s = s.replace(/^ความสามารถของผู้เรียน:\s*/g, isZh ? "学生能力：" : "Student Competency: ");
    s = s.replace(/ลงชื่อ(\.{5,})/g, function (_m, dots) {
      return (isZh ? "签名" : "Signature") + dots;
    });
    return s;
  }

  function translateString(str, lang) {
    if (!str || lang === "th") return str;
    var trimmed = str.trim();
    if (!trimmed) return str;
    var norm = trimmed.replace(/\s+/g, " ");
    var lead = str.match(/^\s*/)[0];
    var trail = str.match(/\s*$/)[0];

    var exact = (DICT[trimmed] && DICT[trimmed][lang]) || (TOKEN_DICT[trimmed] && TOKEN_DICT[trimmed][lang]);
    if (exact) return lead + exact + trail;

    var exactNorm = (DICT[norm] && DICT[norm][lang]) || (TOKEN_DICT[norm] && TOKEN_DICT[norm][lang]);
    if (exactNorm) return lead + exactNorm + trail;

    if (memCache[lang] && memCache[lang][norm]) {
      return lead + memCache[lang][norm] + trail;
    }

    var pat = translatePattern(norm, lang);
    if (!/[\u0E00-\u0E7F]/.test(pat)) {
      return lead + pat + trail;
    }

    var partial = translateStructuredPartial(norm, lang);
    if (partial !== norm) {
      return lead + partial + trail;
    }

    enqueueAutoTranslate(norm, lang);
    return str;
  }

  var lastTranslatedMap = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  function translateElementAttributes(el, lang) {
    if (!el || el.nodeType !== 1) return;
    if (el.closest && el.closest("[data-i18n-skip]")) return;
    var attrs = ["placeholder", "title", "aria-label", "data-tooltip", "data-title"];
    for (var i = 0; i < attrs.length; i++) {
      var attr = attrs[i];
      if (!el.hasAttribute(attr)) continue;
      var origAttr = "data-i18n-orig-" + attr;
      if (!el.hasAttribute(origAttr)) {
        el.setAttribute(origAttr, el.getAttribute(attr) || "");
      }
      var orig = el.getAttribute(origAttr) || "";
      el.setAttribute(attr, lang === "th" ? orig : translateString(orig, lang));
    }
    if (el.tagName === "INPUT" && (el.type === "submit" || el.type === "button") && el.hasAttribute("value")) {
      var origValAttr = "data-i18n-orig-value";
      if (!el.hasAttribute(origValAttr)) {
        el.setAttribute(origValAttr, el.getAttribute("value") || "");
      }
      var origVal = el.getAttribute(origValAttr) || "";
      var nextVal = lang === "th" ? origVal : translateString(origVal, lang);
      el.setAttribute("value", nextVal);
      el.value = nextVal;
    }
  }

  function translateNodeTree(root, lang) {
    if (!root || typeof document === "undefined") return;
    isTranslatingDom = true;
    try {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        var p = node.parentElement;
        if (!p) continue;
        var tag = p.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") continue;
        if (p.closest && p.closest("[data-i18n-skip], .official-doc, .pp1-page-a4, .pp5-page-a4, .pp6-page-a4, #pp5-academic-print-area, #pp6-print-area")) continue;
        var val = node.nodeValue || "";
        if (!val.trim()) continue;
        if (origTextMap) {
          if (!origTextMap.has(node)) {
            origTextMap.set(node, val);
          } else if (lang === "th") {
            node.nodeValue = origTextMap.get(node);
            if (lastTranslatedMap) lastTranslatedMap.delete(node);
            continue;
          } else if (lastTranslatedMap && val !== lastTranslatedMap.get(node) && /[\u0E00-\u0E7F]/.test(val)) {
            origTextMap.set(node, val);
          }
          var base = origTextMap.get(node);
          var next = lang === "th" ? base : translateString(base, lang);
          if (node.nodeValue !== next) node.nodeValue = next;
          if (lastTranslatedMap && lang !== "th") lastTranslatedMap.set(node, next);
        }
      }
      if (root.querySelectorAll) {
        translateElementAttributes(root, lang);
        var all = root.querySelectorAll("[placeholder],[title],[aria-label],[data-tooltip],[data-title],input[type=submit][value],input[type=button][value]");
        for (var i = 0; i < all.length; i++) {
          translateElementAttributes(all[i], lang);
        }
      }
    } finally {
      if (activeObserver && typeof activeObserver.takeRecords === "function") {
        activeObserver.takeRecords();
      }
      isTranslatingDom = false;
    }
  }

  function flagSvg(lang) {
    if (lang === "th") {
      return '<svg width="22" height="15" viewBox="0 0 24 16" aria-hidden="true" style="display:block;border-radius:3px;"><rect width="24" height="16" fill="#A51931"/><rect y="2.67" width="24" height="10.66" fill="#FFFFFF"/><rect y="5.33" width="24" height="5.34" fill="#2D2A4A"/></svg>';
    }
    if (lang === "zh") {
      return '<svg width="22" height="15" viewBox="0 0 24 16" aria-hidden="true" style="display:block;border-radius:3px;"><rect width="24" height="16" fill="#DE2910"/><polygon points="4.5,2.2 5.2,4.3 7.4,4.3 5.6,5.6 6.3,7.7 4.5,6.4 2.7,7.7 3.4,5.6 1.6,4.3 3.8,4.3" fill="#FFDE00"/><circle cx="8.8" cy="2.3" r="0.6" fill="#FFDE00"/><circle cx="10.1" cy="3.8" r="0.6" fill="#FFDE00"/><circle cx="10.1" cy="5.8" r="0.6" fill="#FFDE00"/><circle cx="8.8" cy="7.2" r="0.6" fill="#FFDE00"/></svg>';
    }
    return '<svg width="22" height="15" viewBox="0 0 24 16" aria-hidden="true" style="display:block;border-radius:3px;"><rect width="24" height="16" fill="#012169"/><path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" stroke-width="2.6"/><path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" stroke-width="1.3"/><path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" stroke-width="4.4"/><path d="M12,0 V16 M0,8 H24" stroke="#C8102E" stroke-width="2.4"/></svg>';
  }

  function applyTheme(theme, broadcast) {
    var t = theme === "dark" ? "dark" : "light";
    try { localStorage.setItem(THEME_KEY, t); } catch (_e) {}
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", t);
    }
    var toggles = document.querySelectorAll("[data-sita-theme-toggle]");
    for (var i = 0; i < toggles.length; i++) {
      var ic = toggles[i].querySelector("i");
      if (ic) ic.className = t === "dark" ? "fas fa-sun" : "fas fa-moon";
      toggles[i].setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    }
    if (broadcast !== false) {
      var frame = document.getElementById("app-viewport");
      if (frame && frame.contentWindow) {
        try { frame.contentWindow.postMessage({ type: "SITABUTR_THEME", theme: t }, "*"); } catch (_e) {}
      }
    }
    return t;
  }

  var SCALE_KEY = "sitabutr_text_scale_v1";
  try { localStorage.removeItem(SCALE_KEY); } catch (_e) {}
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.removeAttribute("data-text-scale");
  }

  function lockStandardFontScale() {
    if (typeof document === "undefined" || !document.documentElement) return 1;
    var root = document.documentElement;
    root.removeAttribute("data-text-scale");
    var ratio = 1;
    if (document.body && typeof window.getComputedStyle === "function") {
      try {
        var probe = document.createElement("span");
        probe.setAttribute("aria-hidden", "true");
        probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;font-size:16px !important;line-height:1;top:-9999px;left:-9999px;margin:0;padding:0;border:0;";
        probe.textContent = "Aaกข";
        document.body.appendChild(probe);
        var measured = parseFloat(window.getComputedStyle(probe).fontSize) || 16;
        document.body.removeChild(probe);
        ratio = measured / 16;
      } catch (_e) { ratio = 1; }
    }
    if (ratio > 1.02) {
      var compensated = Math.max(10, Math.min(15, +(15 / ratio).toFixed(2)));
      root.style.fontSize = compensated + "px";
      root.style.setProperty("--sita-os-font-ratio", String(ratio.toFixed(3)));
    } else {
      root.style.fontSize = "15px";
      root.style.setProperty("--sita-os-font-ratio", "1");
    }
    return ratio;
  }

  var origDocTitle = typeof document !== "undefined" ? (document.title || "") : "";

  function setLang(lang, broadcast) {
    currentLang = (lang === "en" || lang === "zh") ? lang : "th";
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_e) {}
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = currentLang === "zh" ? "zh-CN" : currentLang;
    }
    if (typeof document !== "undefined") {
      if (!origDocTitle && document.title) origDocTitle = document.title;
      if (origDocTitle) {
        document.title = currentLang === "th" ? origDocTitle : translateString(origDocTitle, currentLang);
      }
    }
    if (document.body) translateNodeTree(document.body, currentLang);
    var btns = document.querySelectorAll("[data-sita-lang]");
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute("data-sita-lang") === currentLang;
      btns[i].style.outline = active ? "2px solid #facc15" : "1px solid rgba(148,163,184,0.45)";
      btns[i].style.transform = active ? "scale(1.08)" : "scale(1)";
    }
    var themeBtns = document.querySelectorAll("[data-sita-theme-toggle]");
    for (var t = 0; t < themeBtns.length; t++) {
      var lbl = currentLang === "th" ? "สลับโหมดมืด/สว่าง" : translateString("สลับโหมดมืด/สว่าง", currentLang);
      themeBtns[t].setAttribute("aria-label", lbl);
      themeBtns[t].setAttribute("title", currentLang === "th" ? "โหมดมืด / โหมดสว่าง" : translateString("โหมดมืด / โหมดสว่าง", currentLang));
    }
    if (broadcast !== false) {
      var frame = document.getElementById("app-viewport");
      if (frame && frame.contentWindow) {
        try { frame.contentWindow.postMessage({ type: "SITABUTR_LANG", lang: currentLang }, "*"); } catch (_e) {}
      }
    }
    try {
      window.dispatchEvent(new CustomEvent("sitabutr:lang-changed", { detail: { lang: currentLang } }));
    } catch (_e) {}
    return currentLang;
  }

  function renderControls(container) {
    if (!container) return;
    container.setAttribute("data-i18n-skip", "1");
    container.style.display = "inline-flex";
    container.style.alignItems = "center";
    container.style.gap = "6px";

    var langs = ["th", "zh", "en"];
    var labels = { th: "ภาษาไทย", zh: "简体中文", en: "English" };
    var html = "";
    for (var i = 0; i < langs.length; i++) {
      var l = langs[i];
      html += '<button type="button" data-sita-lang="' + l + '" aria-label="' + labels[l] + '" title="' + labels[l] + '" style="padding:3px;border-radius:6px;border:none;background:#ffffff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:transform 0.12s;">' +
        flagSvg(l) + "</button>";
    }
    html += '<button type="button" data-sita-theme-toggle="1" aria-label="สลับโหมดมืด/สว่าง" title="โหมดมืด / โหมดสว่าง" style="width:30px;height:26px;border-radius:7px;border:1px solid rgba(148,163,184,0.45);background:#ffffff;color:#0f172a;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:0.82rem;"><i class="fas fa-moon"></i></button>';
    container.innerHTML = html;

    var langBtns = container.querySelectorAll("[data-sita-lang]");
    for (var j = 0; j < langBtns.length; j++) {
      langBtns[j].addEventListener("click", function () {
        setLang(this.getAttribute("data-sita-lang"), true);
      });
    }
    var thBtn = container.querySelector("[data-sita-theme-toggle]");
    if (thBtn) {
      thBtn.addEventListener("click", function () {
        var cur = "light";
        try { cur = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch (_e) {}
        applyTheme(cur === "dark" ? "light" : "dark", true);
      });
    }
    setLang(currentLang, false);
    try { applyTheme(localStorage.getItem(THEME_KEY) || "light", false); } catch (_e) {}
    lockStandardFontScale();
  }

  if (typeof window !== "undefined") {
    window.addEventListener("message", function (ev) {
      var d = ev && ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "SITABUTR_LANG" && d.lang) setLang(d.lang, false);
      else if (d.type === "SITABUTR_THEME" && d.theme) applyTheme(d.theme, false);
    });
    window.addEventListener("resize", lockStandardFontScale);
    window.addEventListener("orientationchange", lockStandardFontScale);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) lockStandardFontScale();
      });
    }
  }

  function startObserver() {
    if (!document.body || typeof MutationObserver === "undefined") return;
    var timer = null;
    activeObserver = new MutationObserver(function () {
      if (currentLang === "th" || isTranslatingDom) return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        translateNodeTree(document.body, currentLang);
      }, 60);
    });
    activeObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        try { applyTheme(localStorage.getItem(THEME_KEY) || "light", false); } catch (_e) {}
        lockStandardFontScale();
        if (currentLang !== "th") setLang(currentLang, false);
        startObserver();
      });
    } else {
      try { applyTheme(localStorage.getItem(THEME_KEY) || "light", false); } catch (_e) {}
      lockStandardFontScale();
      if (currentLang !== "th") setLang(currentLang, false);
      startObserver();
    }
  }

  function installDeepJsInterceptors() {
    // 1. Native alert / confirm / prompt (invisible to MutationObserver)
    ["alert", "confirm", "prompt"].forEach(function (fnName) {
      try {
        var origFn = global[fnName];
        if (typeof origFn !== "function" || origFn.__sitaI18nWrapped) return;
        var wrapped = function () {
          var args = Array.prototype.slice.call(arguments);
          if (currentLang !== "th") {
            if (typeof args[0] === "string" && /[\u0E00-\u0E7F]/.test(args[0])) {
              args[0] = translateString(args[0], currentLang);
            }
            if (fnName === "prompt" && typeof args[1] === "string" && /[\u0E00-\u0E7F]/.test(args[1])) {
              args[1] = translateString(args[1], currentLang);
            }
          }
          return origFn.apply(global, args);
        };
        wrapped.__sitaI18nWrapped = true;
        global[fnName] = wrapped;
      } catch (_e) {}
    });

    // 2. SweetAlert2 (Swal.fire)
    try {
      if (global.Swal && typeof global.Swal.fire === "function" && !global.Swal.fire.__sitaI18nWrapped) {
        var origFire = global.Swal.fire.bind(global.Swal);
        var wrappedFire = function () {
          var args = Array.prototype.slice.call(arguments);
          if (currentLang !== "th" && args.length > 0) {
            if (args[0] && typeof args[0] === "object" && !Array.isArray(args[0])) {
              var opts = Object.assign({}, args[0]);
              var fields = ["title", "text", "footer", "confirmButtonText", "cancelButtonText", "denyButtonText", "inputPlaceholder"];
              for (var i = 0; i < fields.length; i++) {
                var k = fields[i];
                if (typeof opts[k] === "string" && /[\u0E00-\u0E7F]/.test(opts[k])) {
                  opts[k] = translateString(opts[k], currentLang);
                }
              }
              args[0] = opts;
            } else {
              if (typeof args[0] === "string" && /[\u0E00-\u0E7F]/.test(args[0])) {
                args[0] = translateString(args[0], currentLang);
              }
              if (typeof args[1] === "string" && /[\u0E00-\u0E7F]/.test(args[1])) {
                args[1] = translateString(args[1], currentLang);
              }
            }
          }
          return origFire.apply(null, args);
        };
        wrappedFire.__sitaI18nWrapped = true;
        global.Swal.fire = wrappedFire;
      }
    } catch (_e) {}

    // 3. Chart.js global plugin for <canvas> labels & titles
    try {
      if (global.Chart && typeof global.Chart.register === "function" && !global.__sitaChartI18nRegistered) {
        global.Chart.register({
          id: "sitabutrI18n",
          beforeUpdate: function (chart) {
            if (!chart || !chart.data) return;
            if (!chart.$sitaOrig) {
              chart.$sitaOrig = {
                labels: Array.isArray(chart.data.labels) ? chart.data.labels.slice() : null,
                dsLabels: Array.isArray(chart.data.datasets) ? chart.data.datasets.map(function (d) { return d && d.label; }) : null,
                title: (chart.options && chart.options.plugins && chart.options.plugins.title) ? chart.options.plugins.title.text : undefined
              };
            }
            var orig = chart.$sitaOrig;
            if (orig.labels && Array.isArray(chart.data.labels)) {
              chart.data.labels = orig.labels.map(function (lbl) {
                if (typeof lbl !== "string") return lbl;
                return currentLang === "th" ? lbl : translateString(lbl, currentLang);
              });
            }
            if (orig.dsLabels && Array.isArray(chart.data.datasets)) {
              for (var d = 0; d < chart.data.datasets.length; d++) {
                var baseLbl = orig.dsLabels[d];
                if (typeof baseLbl === "string") {
                  chart.data.datasets[d].label = currentLang === "th" ? baseLbl : translateString(baseLbl, currentLang);
                }
              }
            }
            if (typeof orig.title === "string" && chart.options && chart.options.plugins && chart.options.plugins.title) {
              chart.options.plugins.title.text = currentLang === "th" ? orig.title : translateString(orig.title, currentLang);
            }
          }
        });
        global.__sitaChartI18nRegistered = true;
      }
    } catch (_e) {}
  }

  installDeepJsInterceptors();
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", installDeepJsInterceptors);
    }
    window.addEventListener("load", installDeepJsInterceptors);
  }

  global.SitabutrI18n = {
    getLang: function () { return currentLang; },
    setLang: setLang,
    applyTheme: applyTheme,
    lockStandardFontScale: lockStandardFontScale,
    renderControls: renderControls,
    translateTree: function (el) { if (el && currentLang !== "th") translateNodeTree(el, currentLang); },
    translateText: function (txt) { return translateString(txt, currentLang); }
  };
})(window);
