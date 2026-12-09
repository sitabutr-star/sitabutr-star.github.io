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
    "หน้าแรกเลือกโหมด": { en: "Mode Selection Home", zh: "模式选择首页" }
  };

  var PHRASE_KEYS = Object.keys(DICT).sort(function (a, b) { return b.length - a.length; });

  function translateString(str, lang) {
    if (!str || lang === "th") return str;
    var trimmed = str.trim();
    if (!trimmed) return str;
    if (DICT[trimmed] && DICT[trimmed][lang]) {
      return str.replace(trimmed, DICT[trimmed][lang]);
    }
    var out = str;
    for (var i = 0; i < PHRASE_KEYS.length; i++) {
      var k = PHRASE_KEYS[i];
      // Prevent naive substring splicing of short Thai words inside longer Thai sentences
      if (k.length < 18) continue;
      if (out.indexOf(k) !== -1 && DICT[k] && DICT[k][lang]) {
        out = out.split(k).join(DICT[k][lang]);
      }
    }
    return out;
  }

  function translateElementAttributes(el, lang) {
    if (!el || el.nodeType !== 1) return;
    if (el.closest && el.closest("[data-i18n-skip]")) return;
    var attrs = ["placeholder", "title", "aria-label"];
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
  }

  function translateNodeTree(root, lang) {
    if (!root || typeof document === "undefined") return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var p = node.parentElement;
      if (!p) continue;
      var tag = p.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") continue;
      if (p.closest && p.closest("[data-i18n-skip]")) continue;
      var val = node.nodeValue || "";
      if (!val.trim()) continue;
      if (origTextMap) {
        if (!origTextMap.has(node)) {
          origTextMap.set(node, val);
        } else if (lang === "th") {
          node.nodeValue = origTextMap.get(node);
          continue;
        }
        var base = origTextMap.get(node);
        var next = lang === "th" ? base : translateString(base, lang);
        if (node.nodeValue !== next) node.nodeValue = next;
      }
    }
    if (root.querySelectorAll) {
      translateElementAttributes(root, lang);
      var all = root.querySelectorAll("[placeholder],[title],[aria-label]");
      for (var i = 0; i < all.length; i++) {
        translateElementAttributes(all[i], lang);
      }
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

  function setLang(lang, broadcast) {
    currentLang = (lang === "en" || lang === "zh") ? lang : "th";
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_e) {}
    if (document.body) translateNodeTree(document.body, currentLang);
    var btns = document.querySelectorAll("[data-sita-lang]");
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute("data-sita-lang") === currentLang;
      btns[i].style.outline = active ? "2px solid #facc15" : "1px solid rgba(148,163,184,0.45)";
      btns[i].style.transform = active ? "scale(1.08)" : "scale(1)";
    }
    if (broadcast !== false) {
      var frame = document.getElementById("app-viewport");
      if (frame && frame.contentWindow) {
        try { frame.contentWindow.postMessage({ type: "SITABUTR_LANG", lang: currentLang }, "*"); } catch (_e) {}
      }
    }
    return currentLang;
  }

  function renderControls(container) {
    if (!container) return;
    container.setAttribute("data-i18n-skip", "1");
    container.style.display = "inline-flex";
    container.style.alignItems = "center";
    container.style.gap = "6px";

    var langs = ["th", "zh", "en"];
    var labels = { th: "ภาษาไทย", zh: "中文", en: "English" };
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
  }

  function startObserver() {
    if (!document.body || typeof MutationObserver === "undefined") return;
    var timer = null;
    var obs = new MutationObserver(function () {
      if (currentLang === "th") return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        translateNodeTree(document.body, currentLang);
      }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        try { applyTheme(localStorage.getItem(THEME_KEY) || "light", false); } catch (_e) {}
        if (currentLang !== "th") setLang(currentLang, false);
        startObserver();
      });
    } else {
      try { applyTheme(localStorage.getItem(THEME_KEY) || "light", false); } catch (_e) {}
      if (currentLang !== "th") setLang(currentLang, false);
      startObserver();
    }
  }

  global.SitabutrI18n = {
    getLang: function () { return currentLang; },
    setLang: setLang,
    applyTheme: applyTheme,
    renderControls: renderControls,
    translateText: function (txt) { return translateString(txt, currentLang); }
  };
})(window);
