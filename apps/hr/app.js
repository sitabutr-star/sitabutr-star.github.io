//  ฟังก์ชันแปลง Date เป็น วัน/เดือน/ปี พ.ศ. (Thai Buddhist Era dd/mm/yyyy) สำหรับใช้งานทุกโมดูล
function toThaiBEString(date) {
  if (!date) return '';
  if (typeof date === 'string') {
    const s = date.trim();
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return toThaiBEString(d);
    return s;
  }
  if (isNaN(date.getTime())) return '';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  let y = date.getFullYear();
  if (y < 2400) y += 543;
  return d + '/' + m + '/' + y;
}

const STB_I18N = {
  th: {
    form_main_title: 'แบบฟอร์มรับสมัครงานออนไลน์ (โรงเรียนสีตบุตรบำรุง)',
    back_home: 'กลับหน้าหลัก',
    guidance_title: 'คำแนะนำ: ระบบการกำหนดรหัสพนักงานอัตโนมัติ (Auto Staff ID)',
    guidance_oca_title: '1. Oriental Culture Academy',
    guidance_oca_desc: 'ขึ้นต้นด้วย <strong class="font-mono text-sky-800">OCA</strong> ตามด้วยตัวเลข 5 หลัก เช่น <code class="bg-sky-50 text-sky-800 px-1 py-0.5 rounded font-mono font-bold">OCA00001</code>',
    guidance_k_title: '2. ชมรมนักร้องส่งเสริมศิลปิน',
    guidance_k_desc: 'ขึ้นต้นด้วย <strong class="font-mono text-indigo-800">K</strong> ตามด้วยตัวเลข 5 หลัก เช่น <code class="bg-indigo-50 text-indigo-800 px-1 py-0.5 rounded font-mono font-bold">K00001</code>',
    guidance_gen_title: '3. กลุ่มงาน / ฝ่ายอื่นๆ (ทั่วไป)',
    guidance_gen_desc: 'รหัสตัวเลข <strong class="font-mono text-emerald-800">5 หลัก</strong> เริ่มจาก <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00001</code>, <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00002</code>',
    guidance_zero_dup: 'ระบบมีกลไกป้องกันการออกรหัสซ้ำซ้อน 4 ชั้น (Zero-Duplicate) และสามารถนำเลขว่างจากการลบครูออกกลับมาวนใช้ใหม่อัตโนมัติ',
    sec1_title: '1. ตำแหน่งและกลุ่มงานที่ต้องการสมัคร',
    lbl_position: 'ตำแหน่งที่ต้องการสมัคร *',
    ph_position: 'เช่น ครูผู้สอนวิชาภาษาอังกฤษ',
    lbl_dept: 'กลุ่มงาน / ฝ่าย *',
    lbl_subject: 'กลุ่มสาระ',
    ph_subject: 'เช่น ภาษาต่างประเทศ, วิทยาศาสตร์',
    sec2_title: '2. ประวัติส่วนบุคคล',
    lbl_prefix: 'คำนำหน้าชื่อ *',
    lbl_firstname: 'ชื่อจริง (ภาษาไทย) *',
    ph_firstname: 'ชื่อจริง',
    lbl_lastname: 'นามสกุล (ภาษาไทย) *',
    ph_lastname: 'นามสกุล',
    lbl_fn_en: 'ชื่อ (ภาษาอังกฤษ)',
    lbl_ln_en: 'นามสกุล (ภาษาอังกฤษ)',
    lbl_citizen_id: 'รหัสประจำตัวประชาชน (13 หลัก) *',
    ph_citizen_id: 'เลขบัตร ปชช. 13 หลัก',
    lbl_birthdate: 'วันเกิด *',
    lbl_age: 'อายุผู้สมัคร (คำนวณอัตโนมัติ)',
    sec3_title: '3. ข้อมูลการติดต่อและที่อยู่ปัจจุบัน',
    lbl_phone: 'หมายเลขโทรศัพท์ *',
    lbl_email: 'อีเมล (Email) *',
    lbl_address: 'ที่อยู่ปัจจุบัน *',
    ph_address: 'ระบุที่อยู่ปัจจุบัน เช่น บ้านเลขที่ ซอย ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์',
    sec4_title: '4. อัปโหลดไฟล์เอกสารแนบและรูปถ่าย',
    cert_copy_advice: 'คำแนะนำ: กรุณาเซ็นต์สำเนาถูกต้อง',
    doc_photo: 'รูปถ่ายหน้าตรง / ประจำตัว (Photo)',
    doc_photo_hint: 'รองรับไฟล์ JPG, PNG',
    doc_house_reg: 'สำเนาทะเบียนบ้าน',
    doc_citizen: 'สำเนาบัตรประจำตัวประชาชน',
    doc_license: 'สำเนาใบประกอบวิชาชีพครู',
    doc_transcript: 'สำเนาวุฒิการศึกษา / Transcript',
    doc_bank: 'สำเนาหน้าสมุดบัญชีเงินฝากธนาคาร',
    doc_cert_hint: '* กรุณาเซ็นต์สำเนาถูกต้อง',
    doc_portfolio: 'แฟ้มสะสมผลงาน (Portfolio)',
    doc_portfolio_hint: 'รองรับไฟล์ PDF, Word หรือรูปภาพ',
    doc_medcert: 'ใบรับรองแพทย์ (ถ้ามี)',
    doc_medcert_hint: 'รองรับไฟล์ PDF หรือรูปถ่ายใบรับรองแพทย์',
    doc_other: 'เอกสารอื่นๆ (ถ้ามี)',
    doc_other_hint: 'รองรับไฟล์เอกสารเพิ่มเติมอื่นๆ',
    lbl_notes: 'ข้อความ (แนะนำตัว / ประสบการณ์ทำงานเพิ่มเติม)',
    ph_notes: 'ระบุข้อความแนะนำตัว ทักษะพิเศษ หรือประสบการณ์ทำงานที่ผ่านมา...',
    sec5_title: '5. การยินยอมให้เปิดเผยข้อมูล (PDPA)',
    pdpa_statement: 'ข้าพเจ้าขอรับรองว่าข้อความและเอกสารหลักฐานทั้งหมดเป็นความจริงทุกประการ และยินยอมให้โรงเรียนสีตบุตรบำรุงจัดเก็บ ประมวลผล และตรวจสอบประวัติส่วนบุคคลเพื่อประโยชน์ในการพิจารณาคัดเลือกและบรรจุเป็นบุคลากร ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)',
    consent_check: 'ข้าพเจ้ายินยอมตามเงื่อนไข PDPA และรับรองความถูกต้องของข้อมูลทั้งหมดเพื่อยื่นใบสมัครงาน *',
    btn_reset: 'ล้างข้อมูล',
    btn_submit: 'ส่งใบสมัครงาน',
    doc_btn_view: 'เปิดดูเอกสาร (PDF)',
    doc_no_file: 'ไม่มีไฟล์แนบ'
  },

  en: {
    form_main_title: 'Online Job Application Form (Sitabutr Bamrung School)',
    back_home: 'Back to Home',
    guidance_title: 'Guidance: Automatic Staff ID Numbering System (Auto Staff ID)',
    guidance_oca_title: '1. Oriental Culture Academy',
    guidance_oca_desc: 'Prefix <strong class="font-mono text-sky-800">OCA</strong> followed by 5 digits (e.g. <code class="bg-sky-50 text-sky-800 px-1 py-0.5 rounded font-mono font-bold">OCA00001</code>)',
    guidance_k_title: '2. Artist Promotion Choir Club',
    guidance_k_desc: 'Prefix <strong class="font-mono text-indigo-800">K</strong> followed by 5 digits (e.g. <code class="bg-indigo-50 text-indigo-800 px-1 py-0.5 rounded font-mono font-bold">K00001</code>)',
    guidance_gen_title: '3. Other Departments / General',
    guidance_gen_desc: '<strong class="font-mono text-emerald-800">5-digit numbers</strong> starting from <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00001</code>, <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00002</code>',
    guidance_zero_dup: 'Equipped with 4-Tier Zero-Duplicate architecture and automatic gap-filling recycling for deleted staff IDs.',
    sec1_title: '1. Position & Department Applied',
    lbl_position: 'Position Applied *',
    ph_position: 'e.g. English Language Teacher',
    lbl_dept: 'Department / Division *',
    lbl_subject: 'Subject Group',
    ph_subject: 'e.g. Foreign Languages, Science',
    sec2_title: '2. Personal Profile',
    lbl_prefix: 'Title / Prefix *',
    lbl_firstname: 'First Name (Thai / Local) *',
    ph_firstname: 'First Name',
    lbl_lastname: 'Last Name (Thai / Local) *',
    ph_lastname: 'Last Name',
    lbl_fn_en: 'First Name (English)',
    lbl_ln_en: 'Last Name (English)',
    lbl_citizen_id: 'National ID / Passport No. *',
    ph_citizen_id: '13-digit Citizen ID / Passport',
    lbl_birthdate: 'Date of Birth *',
    lbl_age: 'Age (Auto-calculated)',
    sec3_title: '3. Contact Info & Current Address',
    lbl_phone: 'Phone Number *',
    lbl_email: 'Email Address *',
    lbl_address: 'Current Address *',
    ph_address: 'Current residential address (House No., Street, District, Province, Postal Code)',
    sec4_title: '4. Upload Documents & Attachments',
    cert_copy_advice: 'Note: Please sign Certified True Copy on all copies',
    doc_photo: 'Formal Portrait / Photo',
    doc_photo_hint: 'Supports JPG, PNG images',
    doc_house_reg: 'House Registration Certificate Copy',
    doc_citizen: 'National ID Card / Passport Copy',
    doc_license: 'Teacher License Copy',
    doc_transcript: 'Educational Degree / Transcript Copy',
    doc_bank: 'Bank Passbook Cover Page Copy',
    doc_cert_hint: '* Please sign Certified True Copy',
    doc_portfolio: 'Portfolio & Achievements',
    doc_portfolio_hint: 'Supports PDF, Word, or Image files',
    doc_medcert: 'Medical Certificate (Optional)',
    doc_medcert_hint: 'Supports PDF or Medical Certificate image',
    doc_other: 'Other Supporting Documents (Optional)',
    doc_other_hint: 'Additional certificates or documents',
    lbl_notes: 'Self-Introduction & Work Experience',
    ph_notes: 'Brief self-introduction, special skills, or relevant background...',
    sec5_title: '5. PDPA Consent & Legal Declaration',
    pdpa_statement: 'I hereby certify that all statements and attached documents are true and correct, and consent to Sitabutr Bamrung School collecting, processing, and verifying my personal data for personnel recruitment purposes in compliance with the PDPA.',
    consent_check: 'I agree to the PDPA terms and certify all submitted data is true and accurate *',
    btn_reset: 'Reset Form',
    btn_submit: 'Submit Job Application',
    doc_btn_view: 'View PDF Document',
    doc_no_file: 'No File Attached'
  },

  zh: {
    form_main_title: '在线求职招聘申请表（色打越明中学校）',
    back_home: '返回首页',
    guidance_title: '指南：教职员工自动编号规则 (Auto Staff ID)',
    guidance_oca_title: '1. 东方文化书院 (OCA)',
    guidance_oca_desc: '以 <strong class="font-mono text-sky-800">OCA</strong> 开头，后接 5 位数字，例如 <code class="bg-sky-50 text-sky-800 px-1 py-0.5 rounded font-mono font-bold">OCA00001</code>',
    guidance_k_title: '2. 艺术促进合唱俱乐部',
    guidance_k_desc: '以 <strong class="font-mono text-indigo-800">K</strong> 开头，后接 5 位数字，例如 <code class="bg-indigo-50 text-indigo-800 px-1 py-0.5 rounded font-mono font-bold">K00001</code>',
    guidance_gen_title: '3. 其他教研组 / 行政部门（通用）',
    guidance_gen_desc: '<strong class="font-mono text-emerald-800">5 位纯数字编号</strong>，起始于 <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00001</code>, <code class="bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-mono font-bold">00002</code>',
    guidance_zero_dup: '系统配备 4 层防重号机制 (Zero-Duplicate)，若有员工删除离职，空缺编号自动回收再利用。',
    sec1_title: '1. 意向应聘职位与所属部门',
    lbl_position: '应聘职位 *',
    ph_position: '例如：中文教师 / 英语教师',
    lbl_dept: '所属部门 / 教研组 *',
    lbl_subject: '学科组',
    ph_subject: '例如：外语组、理科组',
    sec2_title: '2. 个人基本资料',
    lbl_prefix: '称谓 *',
    lbl_firstname: '真实姓名（泰文/本地） *',
    ph_firstname: '名',
    lbl_lastname: '姓氏（泰文/本地） *',
    ph_lastname: '姓',
    lbl_fn_en: '英文名 (First Name)',
    lbl_ln_en: '英文姓 (Last Name)',
    lbl_citizen_id: '身份证号 / 护照号 *',
    ph_citizen_id: '13位公民身份证号或护照号',
    lbl_birthdate: '出生日期 *',
    lbl_age: '实足年龄（系统自动计算）',
    sec3_title: '3. 联系方式与现居住地址',
    lbl_phone: '联系电话 *',
    lbl_email: '电子邮箱 *',
    lbl_address: '现居住地址 *',
    ph_address: '请填写详细住址（门牌号、街道、区县、府/省、邮编）',
    sec4_title: '4. 上传证件材料与附件',
    cert_copy_advice: '提示：复印件请签署“核实无误/สำเนาถูกต้อง”',
    doc_photo: '免冠证件照 / 个人近期照片',
    doc_photo_hint: '支持 JPG, PNG 格式图片',
    doc_house_reg: '户口簿复印件',
    doc_citizen: '身份证 / 护照复印件',
    doc_license: '教师资格证复印件',
    doc_transcript: '毕业证书 / 成绩单复印件',
    doc_bank: '银行存折首页复印件',
    doc_cert_hint: '* 请签署复印件属实',
    doc_portfolio: '个人作品集 / 业绩材料 (Portfolio)',
    doc_portfolio_hint: '支持 PDF、Word 或图片材料',
    doc_medcert: '体检合格证明（选填）',
    doc_medcert_hint: '支持 PDF 或体检单照片',
    doc_other: '其他补充证明材料（选填）',
    doc_other_hint: '其他荣誉证书或培训材料',
    lbl_notes: '个人自我介绍与过往工作经历',
    ph_notes: '请简述您的专长技能、教学特长或过往工作经历...',
    sec5_title: '5. 个人信息保护合规确认 (PDPA)',
    pdpa_statement: '本人特此保证所填写的各项信息及提交的证明材料均属实无误，并同意学校依法收集、核实和处理本人个人信息，用于教师招聘录用与背景审查（符合PDPA个人数据保护法规定）。',
    consent_check: '本人已充分阅读并同意PDPA条款，确认提交材料真实有效 *',
    btn_reset: '重置清空',
    btn_submit: '立即提交求职申请',
    doc_btn_view: '打开查看原件 (PDF)',
    doc_no_file: '未上传文件'
  }
};

const DEPARTMENT_TRANSLATIONS = {
  'ฝ่ายวิชาการ': {
    th: 'ฝ่ายวิชาการ',
    en: 'Academic Affairs Department',
    zh: '教务处'
  },
  'ฝ่ายบริหารงานบุคคล': {
    th: 'ฝ่ายบริหารงานบุคคล',
    en: 'Personnel Administration Department',
    zh: '人事行政处'
  },
  'ฝ่ายบริหารทั่วไป': {
    th: 'ฝ่ายบริหารทั่วไป',
    en: 'General Administration Department',
    zh: '总务行政处'
  },
  'ฝ่ายบริหารงบประมาณ': {
    th: 'ฝ่ายบริหารงบประมาณ',
    en: 'Budget Administration Department',
    zh: '财务预算处'
  },
  'ฝ่ายบริหารกิจการนักเรียน': {
    th: 'ฝ่ายบริหารกิจการนักเรียน',
    en: 'Student Affairs Department',
    zh: '学生事务处'
  },
  'กลุ่มสาระการเรียนรู้ภาษาไทย': {
    th: 'กลุ่มสาระการเรียนรู้ภาษาไทย',
    en: 'Thai Language Learning Department',
    zh: '泰语教学组'
  },
  'กลุ่มสาระการเรียนรู้คณิตศาสตร์': {
    th: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์',
    en: 'Mathematics Learning Department',
    zh: '数学教学组'
  },
  'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี': {
    th: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี',
    en: 'Science and Technology Learning Department',
    zh: '科学与技术教学组'
  },
  'กลุ่มสาระการเรียนรู้วิทยาศาสตร์': {
    th: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์',
    en: 'Science Learning Department',
    zh: '科学教学组'
  },
  'กลุ่มสาระการเรียนรู้เทคโนโลยี': {
    th: 'กลุ่มสาระการเรียนรู้เทคโนโลยี',
    en: 'Technology Learning Department',
    zh: '信息技术教学组'
  },
  'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ': {
    th: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ',
    en: 'Foreign Languages Learning Department',
    zh: '外语教学组'
  },
  'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)': {
    th: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)',
    en: 'Chinese Language Learning Department',
    zh: '中文教学组'
  },
  'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)': {
    th: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)',
    en: 'English Language Learning Department',
    zh: '英语教学组'
  },
  'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม': {
    th: 'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',
    en: 'Social Studies, Religion, and Culture Learning Department',
    zh: '社会、宗教与文化教学组'
  },
  'กลุ่มสาระการเรียนรู้สังคมศึกษา ฯ': {
    th: 'กลุ่มสาระการเรียนรู้สังคมศึกษา ฯ',
    en: 'Social Studies Department',
    zh: '社会与文化教学组'
  },
  'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา': {
    th: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา',
    en: 'Health and Physical Education Learning Department',
    zh: '健康与体育教学组'
  },
  'กลุ่มสาระการเรียนรู้ศิลปะ': {
    th: 'กลุ่มสาระการเรียนรู้ศิลปะ',
    en: 'Arts Learning Department',
    zh: '艺术教学组'
  },
  'กลุ่มสาระการเรียนรู้การงานอาชีพ': {
    th: 'กลุ่มสาระการเรียนรู้การงานอาชีพ',
    en: 'Career and Technology Learning Department',
    zh: '职业与技术教学组'
  },
  'กิจกรรมพัฒนาผู้เรียนและแนะแนว': {
    th: 'กิจกรรมพัฒนาผู้เรียนและแนะแนว',
    en: 'Student Development and Guidance Activities',
    zh: '学生发展与升学辅导组'
  },
  'ระดับปฐมวัย (อนุบาล)': {
    th: 'ระดับปฐมวัย (อนุบาล)',
    en: 'Early Childhood Education (Kindergarten)',
    zh: '幼儿教育部（幼儿园）'
  },
  'แผนกปฐมวัย': {
    th: 'แผนกปฐมวัย',
    en: 'Early Childhood Department (Kindergarten)',
    zh: '幼儿教育部（幼儿园）'
  },
  'ครูและบุคลากรทางการศึกษา': {
    th: 'ครูและบุคลากรทางการศึกษา',
    en: 'Teachers & Educational Personnel',
    zh: '教师及教育人员'
  },
  'ผู้บริหาร': {
    th: 'ผู้บริหาร',
    en: 'School Executives & Administration',
    zh: '学校管理层 / 领导班子'
  },
  'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ': {
    th: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ',
    en: 'General Operations (Maid / Driver / Kitchen / Worker)',
    zh: '后勤支持人员（保洁/厨工/司机/勤杂工）'
  },
  'ร้านอาหารโรงเรียน': {
    th: 'ร้านอาหารโรงเรียน',
    en: 'School Canteen & Food Service',
    zh: '学校食堂 / 餐饮部'
  },
  'งานทะเบียนวัดผลและประเมินผล': {
    th: 'งานทะเบียนวัดผลและประเมินผล',
    en: 'Registration and Evaluation Office',
    zh: '教务注册与成绩评估处'
  },
  'งานอนามัยโรงเรียน': {
    th: 'งานอนามัยโรงเรียน',
    en: 'School Health & Infirmary',
    zh: '学校卫生医务室'
  },
  'งานโภชนาการโรงเรียน': {
    th: 'งานโภชนาการโรงเรียน',
    en: 'School Nutrition & Cafeteria',
    zh: '学校营养与膳食处'
  },
  'พนักงานอาคารและสถานที่': {
    th: 'พนักงานอาคารและสถานที่',
    en: 'Building & Facility Operations',
    zh: '校舍与设施后勤处'
  },
  'Oriental Culture Academy': {
    th: 'Oriental Culture Academy (รหัส: OCA00001)',
    en: 'Oriental Culture Academy (ID: OCA00001)',
    zh: '东方文化书院 (编号: OCA00001)'
  },
  'ชมรมนักร้องส่งเสริมศิลปิน': {
    th: 'ชมรมนักร้องส่งเสริมศิลปิน (รหัส: K00001)',
    en: 'Artist Promotion Choir Club (ID: K00001)',
    zh: '艺术促进合唱俱乐部 (编号: K00001)'
  }
};

function getDeptDisplayName(deptName, lang) {
  if (!deptName) return '';
  const d = String(deptName).trim();
  if (lang === 'th') {
    if (d.includes('Oriental') || d.includes('OCA')) return 'Oriental Culture Academy (รหัส: OCA00001)';
    if (d.includes('ส่งเสริมศิลปิน') || d.includes('ชมรม')) return 'ชมรมนักร้องส่งเสริมศิลปิน (รหัส: K00001)';
    return d;
  }

  // 1. Direct match in dictionary
  const trans = DEPARTMENT_TRANSLATIONS[d];
  if (trans && trans[lang]) return trans[lang];

  // 2. Case-insensitive exact match
  for (const k in DEPARTMENT_TRANSLATIONS) {
    if (k.toLowerCase() === d.toLowerCase()) {
      return DEPARTMENT_TRANSLATIONS[k][lang] || d;
    }
  }

  // 3.  Intelligent Keyword / Substring Fallback Engine (ครอบคลุมทุกคำย่อ / ตำแหน่งที่มาจากชีต)
  const isEn = (lang === 'en');
  if (d.includes('Oriental') || d.includes('OCA')) {
    return isEn ? 'Oriental Culture Academy (ID: OCA00001)' : '东方文化书院 (编号: OCA00001)';
  }
  if (d.includes('ส่งเสริมศิลปิน') || d.includes('ชมรม')) {
    return isEn ? 'Artist Promotion Choir Club (ID: K00001)' : '艺术促进合唱俱乐部 (编号: K00001)';
  }
  if (d.includes('วิชาการ')) {
    return isEn ? 'Academic Affairs Department' : '教务处';
  }
  if (d.includes('บุคคล') || d.includes('สวัสดิการ')) {
    return isEn ? 'Personnel Administration Department' : '人事行政处';
  }
  if (d.includes('ทั่วไป') || d.includes('สื่อสารองค์กร')) {
    return isEn ? 'General Administration Department' : '总务行政处';
  }
  if (d.includes('งบประมาณ') || d.includes('การเงิน') || d.includes('บัญชี')) {
    return isEn ? 'Budget & Finance Department' : '财务预算处';
  }
  if (d.includes('กิจการนักเรียน')) {
    return isEn ? 'Student Affairs Department' : '学生事务处';
  }
  if (d.includes('ภาษาไทย')) {
    return isEn ? 'Thai Language Department' : '泰语教学组';
  }
  if (d.includes('คณิตศาสตร์')) {
    return isEn ? 'Mathematics Department' : '数学教学组';
  }
  if (d.includes('วิทยาศาสตร์') && d.includes('เทคโนโลยี')) {
    return isEn ? 'Science and Technology Department' : '科学与技术教学组';
  }
  if (d.includes('วิทยาศาสตร์')) {
    return isEn ? 'Science Department' : '科学教学组';
  }
  if (d.includes('เทคโนโลยี')) {
    return isEn ? 'Technology Department' : '信息技术教学组';
  }
  if (d.includes('จีน')) {
    return isEn ? 'Chinese Language Department' : '中文教学组';
  }
  if (d.includes('อังกฤษ')) {
    return isEn ? 'English Language Department' : '英语教学组';
  }
  if (d.includes('ภาษาต่างประเทศ') || d.includes('ภาษาสากล')) {
    return isEn ? 'Foreign Languages Department' : '外语教学组';
  }
  if (d.includes('สังคม')) {
    return isEn ? 'Social Studies Department' : '社会与文化教学组';
  }
  if (d.includes('สุขศึกษา') || d.includes('พลศึกษา')) {
    return isEn ? 'Health & Physical Education Department' : '健康与体育教学组';
  }
  if (d.includes('ศิลปะ')) {
    return isEn ? 'Arts Department' : '艺术教学组';
  }
  if (d.includes('การงานอาชีพ')) {
    return isEn ? 'Career & Technology Department' : '职业与技术教学组';
  }
  if (d.includes('แนะแนว') || d.includes('พัฒนาผู้เรียน')) {
    return isEn ? 'Student Guidance & Development' : '学生发展与辅导组';
  }
  if (d.includes('ปฐมวัย') || d.includes('อนุบาล')) {
    return isEn ? 'Early Childhood Department (Kindergarten)' : '幼儿教育部（幼儿园）';
  }
  if (d.includes('ทะเบียน') || d.includes('วัดผล')) {
    return isEn ? 'Registration & Evaluation Office' : '教务注册与评估处';
  }
  if (d.includes('อนามัย')) {
    return isEn ? 'School Health & Infirmary' : '学校卫生医务室';
  }
  if (d.includes('โภชนาการ')) {
    return isEn ? 'School Nutrition Office' : '学校营养与膳食处';
  }
  if (d.includes('อาคาร') || d.includes('สถานที่')) {
    return isEn ? 'Building & Facility Operations' : '校舍与设施后勤处';
  }
  if (d.includes('คนงาน') || d.includes('แม่บ้าน') || d.includes('ครัว') || d.includes('ขับรถ') || d.includes('รักษาความปลอดภัย')) {
    return isEn ? 'General Operations (Maid / Driver / Worker)' : '后勤支持人员（保洁/厨工/司机/勤杂工）';
  }
  if (d.includes('ร้านอาหาร')) {
    return isEn ? 'School Canteen / Food Service' : '学校食堂 / 餐饮部';
  }
  if (d.includes('ผู้บริหาร') || d.includes('ผู้อำนวยการ') || d.includes('ผู้จัดการ') || d.includes('ผู้รับใบอนุญาต')) {
    return isEn ? 'School Administration & Executives' : '学校管理层 / 领导班子';
  }
  if (d.includes('ครู') || d.includes('ทางการศึกษา')) {
    return isEn ? 'Teachers & Educational Personnel' : '教师及教育人员';
  }

  return d;
}

//  DOM XSS Sanitizer Utility
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

//  Safe Storage Wrapper (Handles Sandboxed Iframes & Blocked Storage with In-Memory Fallback)
const SafeStorage = {
  memory: {},
  getItem: function(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {}
    return this.memory[key] || null;
  },
  setItem: function(key, val) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, val);
      }
    } catch (e) {}
    this.memory[key] = val;
  },
  getSession: function(key) {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        return window.sessionStorage.getItem(key);
      }
    } catch (e) {}
    return this.memory['session_' + key] || null;
  },
  setSession: function(key, val) {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(key, val);
      }
    } catch (e) {}
    this.memory['session_' + key] = val;
  },
  removeSession: function(key) {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      }
    } catch (e) {}
    delete this.memory['session_' + key];
  }
};

const STB_APP = {
  currentLang: 'th',
  currentView: 'dashboard',
  currentPage: 1,
  pageSize: 10,
  filterStatus: '',
  filterDept: '',
  searchQuery: '',
  searchDebounceTimer: null,
  pendingDeleteId: null,
  toastTimer: null,
  deptChartInstance: null,
  currentUser: null,
  currentStaffList: [],
  currentEditingStaffId: null,
  cachedDepartments: [],
  isSyncPaused: false,
  isSyncing: false,
  syncChannel: null,
  lastSyncTimestamp: null,
  licenseAlertMonths: 3,
  licenseFilterOnly: false,
  licenseActiveFilterType: 'all',

  chartColors: [
    '#2563eb', '#0284c7', '#0d9488', '#16a34a',
    '#f59e0b', '#ea580c', '#8b5cf6', '#ec4899', '#64748b'
  ],

  init: function() {
    try {
      const savedLang = SafeStorage.getItem('STB_LANG') || 'th';
      this.setLanguage(savedLang, false);
      this.licenseAlertMonths = parseInt(SafeStorage.getItem('STB_LICENSE_ALERT_MONTHS') || 3, 10);
      this.updateLicenseThresholdButtons();
      this.checkSavedSession();
      this.loadDashboard();
      this.initThaiDatePickers();
      if (window.SitabutrThaiAddress) {
        window.SitabutrThaiAddress.bind({
          key: 'hr-apply',
          provinceEl: 'stb-app-addr-province',
          districtEl: 'stb-app-addr-district',
          subdistrictEl: 'stb-app-addr-subdistrict',
          zipEl: 'stb-app-addr-postcode'
        });
        window.SitabutrThaiAddress.bind({
          key: 'hr-edit',
          provinceEl: 'stb-form-addr-province',
          districtEl: 'stb-form-addr-district',
          subdistrictEl: 'stb-form-addr-subdistrict',
          zipEl: 'stb-form-addr-postcode'
        });
      }

      // Portal SSO & Guest Public Mode Routing
      const ssoMode = window.SitabutrSSO ? window.SitabutrSSO.getMode() : '';
      const ssoUser = window.SitabutrSSO ? window.SitabutrSSO.getUser() : null;
      const isTeacherSelfService = ssoMode === 'my-profile' || (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode());
      if (ssoMode === 'apply' || (ssoUser && ssoUser.isGuest)) {
        const quickStaff = document.getElementById('stb-quick-staff');
        const navHome = document.getElementById('stb-nav-home');
        const navBrand = document.getElementById('stb-nav-brand');
        if (quickStaff) quickStaff.style.display = 'none';
        if (navHome) navHome.style.display = 'none';
        if (navBrand) navBrand.style.pointerEvents = 'none';
        this.switchView('apply');
      } else if (ssoUser && !ssoUser.isGuest) {
        this.currentUser = {
          username: ssoUser.uid,
          fullName: ssoUser.name,
          role: (ssoUser.isAdmin || ssoUser.isSystemAdmin) ? 'Administrator' : (ssoUser.roleGroup || 'Staff')
        };
        this.updateStaffUserBadge();
        if (isTeacherSelfService) {
          this.loadMyProfileView();
        } else {
          const ssoView = window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' ? window.SitabutrSSO.getView() : '';
          this.switchView(['dashboard', 'staff', 'apply'].includes(ssoView) ? ssoView : 'staff');
        }
        window.addEventListener('sitabutr:nav', (ev) => {
          const v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
          if (['dashboard', 'staff', 'apply'].includes(v)) {
            this.switchView(v);
          }
        });
      }
      
      //  Smart Visibility Polling (Pause when inactive tab to save quota, resume immediately when active)
      document.addEventListener('visibilitychange', () => {
        this.isSyncPaused = document.hidden;
        if (!this.isSyncPaused) {
          this.backgroundSync();
        }
      });

      //  Real-Time Auto Polling (Every 6 seconds)
      setInterval(() => {
        if (!this.isSyncPaused) {
          this.backgroundSync();
        }
      }, 6000);

      //  Multi-Tab Real-time BroadcastChannel & Storage Event
      if (typeof window !== 'undefined') {
        if (typeof window.BroadcastChannel !== 'undefined') {
          try {
            this.syncChannel = new BroadcastChannel('stb_school_sync');
            this.syncChannel.onmessage = (e) => {
              if (e.data && e.data.type) {
                this.onRealtimeEventReceived(e.data);
              }
            };
          } catch (err) {}
        }
        window.addEventListener('storage', (e) => {
          if (e.key === 'stb_sync_event' && e.newValue) {
            try {
              const data = JSON.parse(e.newValue);
              this.onRealtimeEventReceived(data);
            } catch (err) {}
          }
        });
      }
    } catch (e) {
      console.warn('STB_APP init exception handled:', e);
    }
  },

  broadcastRealtimeEvent: function(type, payload = {}) {
    const data = Object.assign({ type, timestamp: Date.now() }, payload);
    if (this.syncChannel) {
      try { this.syncChannel.postMessage(data); } catch (e) {}
    }
    try {
      localStorage.setItem('stb_sync_event', JSON.stringify(data));
    } catch (e) {}
  },

  onRealtimeEventReceived: function(data) {
    // ทำการซิงค์ข้อมูลเบื้องหลังอัตโนมัติอย่างเงียบๆ (Silent Background Sync)
    this.backgroundSync();
    if (this.currentView === 'staff') {
      this.loadStaff(this.currentPage, true);
    }
  },

  updateRealtimeSyncDisplay: function() {
    const timeStr = new Date().toLocaleTimeString('th-TH', { hour12: false });
    const badge = document.getElementById('stb-hdr-sync-text');
    if (badge) {
      badge.textContent = 'Live (' + timeStr + ')';
    }
    const staffBadge = document.getElementById('stb-staff-sync-time');
    if (staffBadge) {
      staffBadge.textContent = 'ซิงค์เรียลไทม์ ' + timeStr;
    }
  },

  setLanguage: function(lang, save = true) {
    if (!STB_I18N[lang]) lang = 'th';
    this.currentLang = lang;
    if (save) {
      SafeStorage.setItem('STB_LANG', lang);
    }

    ['th', 'en', 'zh'].forEach(l => {
      const btn = document.getElementById('stb-lang-' + l);
      if (btn) {
        btn.className = (l === lang) ? 'stb-lang-btn active' : 'stb-lang-btn';
      }
    });

    const dict = STB_I18N[lang];

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && text !== undefined) el.textContent = text;
    };
    const setHtml = (id, html) => {
      const el = document.getElementById(id);
      if (el && html !== undefined) el.innerHTML = html;
    };
    const setPh = (id, placeholder) => {
      const el = document.getElementById(id);
      if (el && placeholder !== undefined) el.placeholder = placeholder;
    };

    setText('stb-txt-form-main-title', dict.form_main_title);
    setText('stb-txt-back-home', dict.back_home);
    setText('stb-txt-guidance-title', dict.guidance_title);
    setText('stb-txt-guidance-oca-title', dict.guidance_oca_title);
    setHtml('stb-txt-guidance-oca-desc', dict.guidance_oca_desc);
    setText('stb-txt-guidance-k-title', dict.guidance_k_title);
    setHtml('stb-txt-guidance-k-desc', dict.guidance_k_desc);
    setText('stb-txt-guidance-gen-title', dict.guidance_gen_title);
    setHtml('stb-txt-guidance-gen-desc', dict.guidance_gen_desc);
    setText('stb-txt-guidance-zero-dup', dict.guidance_zero_dup);

    setText('stb-txt-sec1-title', dict.sec1_title);
    setText('stb-lbl-position', dict.lbl_position);
    setPh('stb-app-position', dict.ph_position);
    setText('stb-lbl-dept', dict.lbl_dept);
    setText('stb-lbl-subject-group', dict.lbl_subject);
    setText('stb-lbl-form-subject', dict.lbl_subject);

    setText('stb-txt-sec2-title', dict.sec2_title);
    setText('stb-lbl-prefix', dict.lbl_prefix);
    setText('stb-lbl-firstname', dict.lbl_firstname);
    setPh('stb-app-firstname', dict.ph_firstname);
    setText('stb-lbl-lastname', dict.lbl_lastname);
    setPh('stb-app-lastname', dict.ph_lastname);
    setText('stb-lbl-fn-en', dict.lbl_fn_en);
    setText('stb-lbl-ln-en', dict.lbl_ln_en);
    setText('stb-lbl-citizen-id', dict.lbl_citizen_id);
    setPh('stb-app-citizen-id', dict.ph_citizen_id);
    setText('stb-lbl-birthdate', dict.lbl_birthdate);
    setText('stb-lbl-age', dict.lbl_age);

    setText('stb-txt-sec3-title', dict.sec3_title);
    setText('stb-lbl-phone', dict.lbl_phone);
    setText('stb-lbl-email', dict.lbl_email);
    setText('stb-lbl-address', dict.lbl_address);
    setPh('stb-app-address', dict.ph_address);

    setText('stb-txt-sec4-title', dict.sec4_title);
    setText('stb-txt-cert-copy-advice', dict.cert_copy_advice);
    setHtml('stb-lbl-doc-photo', '<i class="fa-solid fa-camera text-sky-600 mr-1"></i> ' + escapeHtml(dict.doc_photo));
    setText('stb-txt-doc-photo-hint', dict.doc_photo_hint);
    setHtml('stb-lbl-doc-house-reg', '<i class="fa-solid fa-house-chimney text-cyan-600 mr-1"></i> ' + escapeHtml(dict.doc_house_reg));
    setText('stb-txt-doc-house-hint', dict.doc_cert_hint);
    setHtml('stb-lbl-doc-citizen', '<i class="fa-solid fa-id-card-clip text-indigo-600 mr-1"></i> ' + escapeHtml(dict.doc_citizen));
    setText('stb-txt-doc-citizen-hint', dict.doc_cert_hint);
    setHtml('stb-lbl-doc-license', '<i class="fa-solid fa-certificate text-amber-600 mr-1"></i> ' + escapeHtml(dict.doc_license));
    setText('stb-txt-doc-license-hint', dict.doc_cert_hint);
    setHtml('stb-lbl-doc-transcript', '<i class="fa-solid fa-graduation-cap text-emerald-600 mr-1"></i> ' + escapeHtml(dict.doc_transcript));
    setText('stb-txt-doc-transcript-hint', dict.doc_cert_hint);
    setHtml('stb-lbl-doc-bank', '<i class="fa-solid fa-building-columns text-teal-600 mr-1"></i> ' + escapeHtml(dict.doc_bank));
    setText('stb-txt-doc-bank-hint', dict.doc_cert_hint);
    setHtml('stb-lbl-doc-portfolio', '<i class="fa-solid fa-folder-open text-orange-600 mr-1"></i> ' + escapeHtml(dict.doc_portfolio));
    setText('stb-txt-doc-portfolio-hint', dict.doc_portfolio_hint);
    setHtml('stb-lbl-doc-medcert', '<i class="fa-solid fa-file-medical text-rose-600 mr-1"></i> ' + escapeHtml(dict.doc_medcert));
    setText('stb-txt-doc-medcert-hint', dict.doc_medcert_hint);
    setHtml('stb-lbl-doc-other', '<i class="fa-solid fa-paperclip text-purple-600 mr-1"></i> ' + escapeHtml(dict.doc_other));
    setText('stb-txt-doc-other-hint', dict.doc_other_hint);
    setText('stb-lbl-notes', dict.lbl_notes);
    setPh('stb-app-notes', dict.ph_notes);

    setText('stb-txt-sec5-title', dict.sec5_title);
    setText('stb-txt-pdpa-statement', dict.pdpa_statement);
    setText('stb-lbl-consent-check', dict.consent_check);
    setText('stb-btn-reset-app', dict.btn_reset);
    setText('stb-txt-btn-submit', dict.btn_submit);

    const prefixSelect = document.getElementById('stb-app-prefix');
    if (prefixSelect) {
      const curPrefix = prefixSelect.value;
      if (lang === 'en') {
        prefixSelect.innerHTML = 
          '<option value="นาย" ' + (curPrefix === 'นาย' ? 'selected' : '') + '>Mr.</option>' +
          '<option value="นาง" ' + (curPrefix === 'นาง' ? 'selected' : '') + '>Mrs.</option>' +
          '<option value="นางสาว" ' + (curPrefix === 'นางสาว' ? 'selected' : '') + '>Miss / Ms.</option>' +
          '<option value="ดร." ' + (curPrefix === 'ดร.' ? 'selected' : '') + '>Dr.</option>';
      } else if (lang === 'zh') {
        prefixSelect.innerHTML = 
          '<option value="นาย" ' + (curPrefix === 'นาย' ? 'selected' : '') + '>先生 (Mr.)</option>' +
          '<option value="นาง" ' + (curPrefix === 'นาง' ? 'selected' : '') + '>女士 (Mrs.)</option>' +
          '<option value="นางสาว" ' + (curPrefix === 'นางสาว' ? 'selected' : '') + '>小姐 (Miss)</option>' +
          '<option value="ดร." ' + (curPrefix === 'ดร.' ? 'selected' : '') + '>博士 (Dr.)</option>';
      } else {
        prefixSelect.innerHTML = 
          '<option value="นาย" ' + (curPrefix === 'นาย' ? 'selected' : '') + '>นาย</option>' +
          '<option value="นาง" ' + (curPrefix === 'นาง' ? 'selected' : '') + '>นาง</option>' +
          '<option value="นางสาว" ' + (curPrefix === 'นางสาว' ? 'selected' : '') + '>นางสาว</option>' +
          '<option value="ดร." ' + (curPrefix === 'ดร.' ? 'selected' : '') + '>ดร.</option>';
      }
    }

    //  สลับภาษาสำหรับหัวตารางและข้อความกลุ่มงาน / ฝ่าย
    setText('stb-txt-filter-dept-label', (lang === 'en') ? 'Department / Division:' : ((lang === 'zh') ? '所属部门 / 教研组:' : 'กลุ่มงาน / ฝ่าย:'));
    setText('stb-th-dept', (lang === 'en') ? 'Department / Division' : ((lang === 'zh') ? '所属部门 / 教研组' : 'กลุ่มงาน / ฝ่าย'));
    setText('stb-th-alert-dept', (lang === 'en') ? 'Position / Department' : ((lang === 'zh') ? '职位 / 所属部门' : 'ตำแหน่ง / ฝ่าย'));
    setText('stb-lbl-form-dept', (lang === 'en') ? 'Department / Division *' : ((lang === 'zh') ? '所属部门 / 教研组 *' : 'กลุ่มงาน / ฝ่าย *'));
    setPh('stb-form-dept', (lang === 'en') ? 'Department / Division' : ((lang === 'zh') ? '所属部门 / 教研组' : 'กลุ่มงาน / ฝ่าย'));
    setText('stb-txt-modal-sec1', (lang === 'en') ? '1. Position & Department Info' : ((lang === 'zh') ? '1. 职位与部门信息' : '1. ข้อมูลตำแหน่งและกลุ่มงาน'));

    //  สลับภาษาสำหรับช่องใบประกอบวิชาชีพในแบบฟอร์ม
    setText('stb-lbl-app-license-no', (lang === 'en') ? 'License Number' : ((lang === 'zh') ? '教师资格证号' : 'เลขที่ใบอนุญาต'));
    setText('stb-lbl-app-license-issue', (lang === 'en') ? 'Issue Date' : ((lang === 'zh') ? '签发日期' : 'วันออกใบอนุญาต'));
    setText('stb-lbl-app-license-expire', (lang === 'en') ? 'Expiration Date' : ((lang === 'zh') ? '到期日期' : 'วันหมดอายุ'));
    setPh('stb-app-license-no', (lang === 'en') ? 'e.g. 66xxxxxxxxxxxx' : ((lang === 'zh') ? '例如 66xxxxxxxxxxxx' : 'เช่น 66xxxxxxxxxxxx'));
    setPh('stb-app-license-issue-date', (lang === 'en') ? 'DD/MM/YYYY' : ((lang === 'zh') ? '日/月/年' : 'วว/ดด/ปปปป'));
    setPh('stb-app-license-expire-date', (lang === 'en') ? 'DD/MM/YYYY' : ((lang === 'zh') ? '日/月/年' : 'วว/ดด/ปปปป'));

    //  สลับภาษาสำหรับตัวเลือกกลุ่มงาน / ฝ่าย และกลุ่มสาระ ทันที
    this.updateDeptSelects(this.cachedDepartments);
    this.updatePositionAndSubjectSelects(this.cachedPositions);

    //  หากตารางบุคลากรเปิดอยู่ ให้รีเฟรชตารางเพื่ออัปเดตภาษาของกลุ่มงาน/ฝ่ายทันที
    if (this.currentStaffList && this.currentStaffList.length > 0) {
      this.renderStaffTable(this.currentStaffList);
    }

    //  สลับภาษาของปฏิทิน Flatpickr ให้ตรงตามภาษาที่เลือกทันที
    this.initThaiDatePickers(true);
  },

  fileToBase64: function(fileInputId) {
    return new Promise((resolve) => {
      const input = document.getElementById(fileInputId);
      if (!input || !input.files || input.files.length === 0) {
        return resolve(null);
      }
      const file = input.files[0];

      //  หากเป็นรูปภาพ ให้บีบอัดขนาดภาพฝั่งเบราว์เซอร์อัตโนมัติ (ลดขนาดจาก 8-10MB เหลือ ~300KB)
      // ป้องกัน google.script.run เกินขีดจำกัดขนาด Payload และช่วยให้อัปโหลดเข้า Google Drive ได้เร็ว 100%
      if (file.type && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
          const img = new Image();
          img.onload = function() {
            try {
              const canvas = document.createElement('canvas');
              let width = img.width;
              let height = img.height;
              const maxDim = 1280;
              if (width > maxDim || height > maxDim) {
                if (width > height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, width, height);
              const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.80);
              const base64Data = compressedDataUrl.split(',')[1];
              resolve({
                filename: (file.name.replace(/\.[^/.]+$/, '') || 'photo') + '.jpg',
                mimeType: 'image/jpeg',
                base64: base64Data
              });
            } catch (canvasErr) {
              const base64Data = e.target.result.split(',')[1];
              resolve({
                filename: file.name,
                mimeType: file.type || 'application/octet-stream',
                base64: base64Data
              });
            }
          };
          img.onerror = function() {
            const base64Data = e.target.result.split(',')[1];
            resolve({
              filename: file.name,
              mimeType: file.type || 'application/octet-stream',
              base64: base64Data
            });
          };
          img.src = e.target.result;
        };
        reader.onerror = function() { resolve(null); };
        reader.readAsDataURL(file);
      } else {
        // PDF หรือไฟล์เอกสารอื่นๆ
        const reader = new FileReader();
        reader.onload = function(e) {
          const base64Data = e.target.result.split(',')[1];
          resolve({
            filename: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64: base64Data
          });
        };
        reader.onerror = function() { resolve(null); };
        reader.readAsDataURL(file);
      }
    });
  },

  //  ระบบปฏิทินภาษาไทย Flatpickr (บังคับลำดับ วัน / เดือน / ปี พ.ศ. เสมอ 100% ทุกเครื่อง)
  initThaiDatePickers: function(forceReinit = false) {
    if (typeof flatpickr === 'undefined') return;

    const toThaiBEString = (date) => {
      if (!date || isNaN(date.getTime())) return '';
      const d = String(date.getDate()).padStart(2, '0');
      const m = String(date.getMonth() + 1).padStart(2, '0');
      let y = date.getFullYear();
      if (y < 2400) y += 543;
      return d + '/' + m + '/' + y;
    };

    const parseAnyDate = (dateStr) => {
      if (!dateStr) return null;
      const str = String(dateStr).trim();
      if (str.includes('/')) {
        const parts = str.split('/');
        if (parts.length === 3) {
          let y = parseInt(parts[2], 10);
          if (y > 2400) y -= 543;
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[0], 10);
          return new Date(y, m, d);
        }
      } else if (str.includes('-')) {
        const parts = str.split('T')[0].split('-');
        if (parts.length === 3) {
          let y = parseInt(parts[0], 10);
          if (y > 2400) y -= 543;
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          return new Date(y, m, d);
        }
      }
      return null;
    };

    const self = this;
    const currentLocale = (this.currentLang === 'zh') ? 'zh' : ((this.currentLang === 'en') ? 'default' : 'th');

    document.querySelectorAll('.stb-flatpickr').forEach(input => {
      if (input._flatpickr) {
        if (forceReinit) {
          input._flatpickr.destroy();
        } else {
          return;
        }
      }

      flatpickr(input, {
        locale: currentLocale,
        dateFormat: 'd/m/Y',
        allowInput: true,
        disableMobile: true, // บังคับใช้ธีมมาตรฐานเดียวกันทั้งคอมพิวเตอร์และมือถือ
        formatDate: function(date) {
          return toThaiBEString(date);
        },
        parseDate: function(dateStr) {
          return parseAnyDate(dateStr);
        },
        onReady: function(selectedDates, dateStr, instance) {
          self.updateFlatpickrHeaderBE(instance);
        },
        onMonthChange: function(selectedDates, dateStr, instance) {
          self.updateFlatpickrHeaderBE(instance);
        },
        onYearChange: function(selectedDates, dateStr, instance) {
          self.updateFlatpickrHeaderBE(instance);
        },
        onOpen: function(selectedDates, dateStr, instance) {
          self.updateFlatpickrHeaderBE(instance);
        },
        onChange: function(selectedDates, dateStr, instance) {
          const val = input.value;
          if (input.id === 'stb-app-birthdate') {
            self.onBirthDateChange(val);
          } else if (input.id === 'stb-form-birthdate') {
            self.onModalBirthDateChange(val);
          } else if (input.id === 'stb-app-license-issue-date') {
            self.onLicenseIssueDateChange(val, false);
          } else if (input.id === 'stb-app-license-expire-date') {
            self.onAppLicenseDateChange();
          } else if (input.id === 'stb-form-license-issue-date') {
            self.onLicenseIssueDateChange(val, true);
          } else if (input.id === 'stb-form-license-expire-date') {
            self.onModalLicenseExpireDateChange(val);
          }
        }
      });
    });
  },

  updateFlatpickrHeaderBE: function(instance) {
    if (!instance || !instance.calendarContainer) return;
    setTimeout(() => {
      const yearWrapper = instance.calendarContainer.querySelector('.flatpickr-current-month');
      const yearInput = instance.calendarContainer.querySelector('.cur-year');
      if (yearInput) {
        const adYear = parseInt(yearInput.value, 10);
        if (!isNaN(adYear) && adYear < 2400) {
          const beYear = adYear + 543;
          yearInput.title = 'พ.ศ. ' + beYear;
          let beBadge = instance.calendarContainer.querySelector('.stb-be-year-badge');
          if (!beBadge && yearWrapper) {
            beBadge = document.createElement('span');
            beBadge.className = 'stb-be-year-badge text-[11px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded ml-1 border border-sky-200 pointer-events-none';
            yearWrapper.appendChild(beBadge);
          }
          if (beBadge) {
            beBadge.textContent = 'พ.ศ. ' + beYear;
          }
        }
      }
    }, 10);
  },

  onBirthDateChange: function(birthDateVal) {
    if (!birthDateVal) return;
    const age = this.calculateAgeFromBirthDate(birthDateVal);
    const ageInput = document.getElementById('stb-app-age');
    if (ageInput && age && age !== '-') {
      ageInput.value = age;
    }
  },

  onModalBirthDateChange: function(birthDateVal) {
    if (!birthDateVal) return;
    const age = this.calculateAgeFromBirthDate(birthDateVal);
    const ageInput = document.getElementById('stb-form-age');
    if (ageInput && age && age !== '-') {
      ageInput.value = age;
    }
  },

  checkSavedSession: function() {
    try {
      const saved = SafeStorage.getSession('STB_AUTH_USER');
      if (saved) {
        this.currentUser = JSON.parse(saved);
        this.updateStaffUserBadge();
      }
    } catch (e) {}
  },

  updateStaffUserBadge: function() {
    const badge = document.getElementById('stb-staff-user-badge');
    const label = document.getElementById('stb-staff-username-label');
    if (badge && label && this.currentUser) {
      badge.classList.remove('hidden');
      label.textContent = this.currentUser.fullName || this.currentUser.username;
    }
  },

  accessStaffManagement: function(initialStatusFilter = '') {
    if (!this.currentUser && window.SitabutrSSO) {
      const sso = window.SitabutrSSO.getUser();
      if (sso && !sso.isGuest) {
        this.currentUser = { username: sso.uid, fullName: sso.name, role: sso.isSystemAdmin ? 'Administrator' : sso.roleGroup };
        this.updateStaffUserBadge();
      }
    }
    if (!this.currentUser) {
      this.openLoginModal();
      return;
    }
    this.pendingLicenseAlertOnLogin = true;
    this.switchView('staff');
    if (initialStatusFilter) {
      setTimeout(() => {
        this.setFilterTab(initialStatusFilter);
      }, 100);
    }
  },

  openLoginModal: function() {
    const modal = document.getElementById('stb-login-modal');
    if (!modal) return;
    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
    setTimeout(() => {
      document.getElementById('stb-login-user')?.focus();
    }, 100);
  },

  closeLoginModal: function() {
    const modal = document.getElementById('stb-login-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.style.pointerEvents = 'none';
    }
  },

  submitLoginForm: function(e) {
    e.preventDefault();
    const btnSubmit = document.getElementById('stb-btn-login-submit');
    const username = document.getElementById('stb-login-user').value.trim();
    const password = document.getElementById('stb-login-pass').value.trim();

    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> <span>กำลังตรวจสอบสิทธิ์...</span>';
    }

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> <span>เข้าสู่ระบบจัดการ</span>';
          }
          if (res && res.success) {
            if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('hr_apply');
            this.currentUser = res.user;
            SafeStorage.setSession('STB_AUTH_USER', JSON.stringify(res.user));
            this.updateStaffUserBadge();
            this.closeLoginModal();
            this.showToast(res.message, true, 'เข้าสู่ระบบสำเร็จ');
            this.pendingLicenseAlertOnLogin = true;
            this.switchView('staff');
          } else {
            this.showToast(res ? res.message : 'เข้าสู่ระบบไม่สำเร็จ', false, 'ข้อผิดพลาด');
          }
        })
        .withFailureHandler((err) => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> <span>เข้าสู่ระบบจัดการ</span>';
          }
          this.showToast('เกิดข้อผิดพลาด: ' + err.toString(), false);
        })
        .verifyLogin(username, password);
    }
  },

  logout: function() {
    const actorName = this.currentUser ? (this.currentUser.username + ' (' + this.currentUser.fullName + ')') : 'User';
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withFailureHandler(() => {})
        .logClientActivity('AUTHENTICATION', 'ออกจากระบบจัดการฐานข้อมูลครู', actorName, '-', 'ผู้ใช้งานกดออกจากระบบ (Logout)');
    }

    this.currentUser = null;
    SafeStorage.removeSession('STB_AUTH_USER');
    const badge = document.getElementById('stb-staff-user-badge');
    if (badge) badge.classList.add('hidden');
    this.showToast('ออกจากระบบเรียบร้อยแล้ว', true, 'ออกจากระบบ');
    this.switchView('dashboard');
  },

  switchView: function(viewName) {
    if (viewName === 'staff' && !this.currentUser) {
      this.accessStaffManagement();
      return;
    }

    this.currentView = viewName;
    ['dashboard', 'apply', 'staff'].forEach(v => {
      const viewEl = document.getElementById('stb-view-' + v);
      if (viewEl) {
        if (v === viewName) {
          viewEl.classList.remove('hidden');
        } else {
          viewEl.classList.add('hidden');
        }
      }
    });

    if (viewName === 'dashboard') this.loadDashboard();
    else if (viewName === 'apply') {
      if (this.cachedDepartments && this.cachedDepartments.length > 0) {
        this.updateDeptSelects(this.cachedDepartments);
      }
      this.updatePositionAndSubjectSelects(this.cachedPositions);
      setTimeout(() => this.initThaiDatePickers(), 50);
    } else if (viewName === 'staff') {
      this.updateStaffUserBadge();
      this.loadStaff(1);
    }
  },

  setFilterTab: function(tabStatus) {
    this.filterStatus = tabStatus || '';

    const btnAll = document.getElementById('stb-tab-all');
    const btnTch = document.getElementById('stb-tab-teachers');

    [btnAll, btnTch].forEach(b => {
      if (b) {
        b.className = 'px-4 py-2 rounded-xl bg-white text-slate-600 border border-slate-200 hover:bg-slate-50';
      }
    });

    if (!this.filterStatus && btnAll) btnAll.className = 'px-4 py-2 rounded-xl bg-blue-600 text-white shadow-xs';
    else if (this.filterStatus === 'ครู' && btnTch) btnTch.className = 'px-4 py-2 rounded-xl bg-blue-600 text-white shadow-xs';

    this.loadStaff(1);
  },

  showToast: function(message, isSuccess = true, title = 'แจ้งเตือนระบบ') {
    const toast = document.getElementById('stb-toast');
    const toastTitle = document.getElementById('stb-toast-title');
    const toastMsg = document.getElementById('stb-toast-msg');
    const toastIcon = document.getElementById('stb-toast-icon');
    const toastIconBox = document.getElementById('stb-toast-icon-box');
    if (!toast || !toastMsg) return;

    if (toastTitle) toastTitle.textContent = title;
    toastMsg.textContent = message;

    if (toastIcon && toastIconBox) {
      if (isSuccess) {
        toastIcon.className = 'fa-solid fa-circle-check text-emerald-600';
        toastIconBox.className = 'w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0 mt-0.5';
      } else {
        toastIcon.className = 'fa-solid fa-triangle-exclamation text-amber-600';
        toastIconBox.className = 'w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg shrink-0 mt-0.5';
      }
    }

    clearTimeout(this.toastTimer);
    toast.classList.remove('toast-hide');
    toast.classList.add('toast-show');

    this.toastTimer = setTimeout(() => {
      this.hideToast();
    }, 3500);
  },

  hideToast: function() {
    const toast = document.getElementById('stb-toast');
    if (toast) {
      toast.classList.remove('toast-show');
      toast.classList.add('toast-hide');
    }
  },

  backgroundSync: function() {
    if (this.isSyncing) return;
    if (typeof google === 'undefined' || !google.script || !google.script.run) return;
    this.isSyncing = true;

    const onComplete = () => {
      this.isSyncing = false;
      this.lastSyncTimestamp = new Date();
      this.updateRealtimeSyncDisplay();
    };

    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success) {
          if (res.departments) {
            this.cachedDepartments = res.departments;
            this.updateDeptSelects(res.departments);
          }
          if (res.groupCounts) {
            this.renderGroupFilterPills(res.groupCounts);
          }
          if (res.positions) {
            this.cachedPositions = res.positions;
            this.updatePositionAndSubjectSelects(res.positions);
          }
          if (this.currentView === 'dashboard') {
            document.getElementById('stb-kpi-staff').textContent = res.stats.totalStaff;
            document.getElementById('stb-kpi-applicants').textContent = res.stats.totalApplicants || '0';
            this.renderPositionChartAndStats(res.stats.positionCounts, res.stats.totalStaff);
          }
        }
        
        //  If currently in staff view and modal is NOT open, silently refresh staff list
        if (this.currentView === 'staff' && !this.currentEditingStaffId) {
          this.loadStaff(this.currentPage, true, onComplete);
        } else {
          onComplete();
        }
      })
      .withFailureHandler((err) => {
        console.warn('Background sync failed:', err);
        onComplete();
      })
      .getInitialDashboardData();
  },

  loadDashboard: function() {
    if (typeof google === 'undefined' || !google.script || !google.script.run) return;
    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success) {
          if (res.departments) {
            this.cachedDepartments = res.departments;
            this.updateDeptSelects(res.departments);
          }
          if (res.groupCounts) {
            this.renderGroupFilterPills(res.groupCounts);
          }
          if (res.positions) {
            this.cachedPositions = res.positions;
            this.updatePositionAndSubjectSelects(res.positions);
          }
          document.getElementById('stb-kpi-staff').textContent = res.stats.totalStaff;
          document.getElementById('stb-kpi-applicants').textContent = res.stats.totalApplicants || '0';
          this.renderPositionChartAndStats(res.stats.positionCounts, res.stats.totalStaff);
        }
      })
      .withFailureHandler((err) => {
        this.showToast('โหลดข้อมูลล้มเหลว: ' + err.toString(), false);
      })
      .getInitialDashboardData();
  },

  updateDeptSelects: function(departments) {
    if (!departments || departments.length === 0) {
      departments = [
        'ผู้บริหาร',
        'ครูและบุคลากรทางการศึกษา',
        'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ',
        'ร้านอาหารโรงเรียน',
        'Oriental Culture Academy',
        'ชมรมนักร้องส่งเสริมศิลปิน',
        'มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'
      ];
    }
    this.cachedDepartments = departments;
    
    const appDeptSelect = document.getElementById('stb-app-dept');
    if (appDeptSelect) {
      const curAppVal = appDeptSelect.value || 'ครูและบุคลากรทางการศึกษา';
      appDeptSelect.innerHTML = departments.map(d => {
        const isSelected = (d === curAppVal) ? 'selected' : '';
        const displayText = getDeptDisplayName(d, this.currentLang);
        return '<option value="' + escapeHtml(d) + '" ' + isSelected + '>' + escapeHtml(displayText) + '</option>';
      }).join('');
    }

    const filterSelect = document.getElementById('stb-staff-dept-filter');
    if (filterSelect) {
      const curFilterVal = filterSelect.value;
      const allText = (this.currentLang === 'en') ? 'All Staff Categories / Departments' : (this.currentLang === 'zh' ? '全部人员类型 / 部门' : 'ทุกกลุ่มงาน / ฝ่าย (ประเภทบุคลากร)');
      filterSelect.innerHTML = '<option value="">' + allText + '</option>' +
        departments.map(d => {
          const displayText = getDeptDisplayName(d, this.currentLang);
          return '<option value="' + escapeHtml(d) + '" ' + (d === curFilterVal ? 'selected' : '') + '>' + escapeHtml(displayText) + '</option>';
        }).join('') +
        '<option value="__EMPTY__" ' + (curFilterVal === '__EMPTY__' ? 'selected' : '') + '>ยังไม่ระบุกลุ่ม</option>' +
        '<option value="__APPLICANTS__" ' + (curFilterVal === '__APPLICANTS__' ? 'selected' : '') + '>ผู้สมัครงานรอพิจารณา</option>';
    }
    const newDeptSelect = document.getElementById('stb-new-department');
    if (newDeptSelect) {
      const curNewVal = newDeptSelect.value || 'ครูและบุคลากรทางการศึกษา';
      newDeptSelect.innerHTML = departments.map(d => {
        const displayText = getDeptDisplayName(d, this.currentLang);
        return '<option value="' + escapeHtml(d) + '" ' + (d === curNewVal ? 'selected' : '') + '>' + escapeHtml(displayText) + '</option>';
      }).join('');
    }
  },

  //  ดึงข้อมูลตำแหน่งและกลุ่มสาระจากฐานข้อมูลมาแสดงในตัวเลือกกลุ่มสาระ (Dropdown)
  updatePositionAndSubjectSelects: function(positions) {
    if (!positions || positions.length === 0) {
      positions = [
        'กลุ่มสาระการเรียนรู้ภาษาไทย',
        'กลุ่มสาระการเรียนรู้คณิตศาสตร์',
        'กลุ่มสาระการเรียนรู้วิทยาศาสตร์',
        'กลุ่มสาระการเรียนรู้เทคโนโลยี',
        'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)',
        'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)',
        'กลุ่มสาระการเรียนรู้สังคมศึกษา ฯ',
        'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา',
        'กลุ่มสาระการเรียนรู้ศิลปะ',
        'กลุ่มสาระการเรียนรู้การงานอาชีพ',
        'แผนกปฐมวัย',
        'ครูผู้สอน',
        'งานทะเบียนวัดผลและประเมินผล',
        'งานอนามัยโรงเรียน',
        'งานโภชนาการโรงเรียน',
        'เจ้าหน้าที่บัญชี',
        'พนักงานอาคารและสถานที่',
        'พนักงานขับรถ',
        'พนักงานรักษาความปลอดภัย',
        'แม่บ้าน',
        'ร้านอาหารโรงเรียน',
        'ชมรมนักร้องส่งเสริมศิลปิน',
        'Oriental Culture Academy'
      ];
    }
    this.cachedPositions = positions;

    const subjects = positions.filter(p => p.includes('กลุ่มสาระ') || p.includes('ปฐมวัย'));
    const others = positions.filter(p => !p.includes('กลุ่มสาระ') && !p.includes('ปฐมวัย'));

    const renderOptions = (curVal) => {
      let html = '<option value="">-- เลือกกลุ่มสาระ --</option>';
      if (subjects.length > 0) {
        html += '<optgroup label="กลุ่มสาระการเรียนรู้">';
        subjects.forEach(s => {
          const isSel = (s === curVal) ? 'selected' : '';
          const disp = getDeptDisplayName(s, this.currentLang) || s;
          html += '<option value="' + escapeHtml(s) + '" ' + isSel + '>' + escapeHtml(disp) + '</option>';
        });
        html += '</optgroup>';
      }
      if (others.length > 0) {
        html += '<optgroup label="ตำแหน่งอื่นๆ ในฐานข้อมูล">';
        others.forEach(o => {
          const isSel = (o === curVal) ? 'selected' : '';
          const disp = getDeptDisplayName(o, this.currentLang) || o;
          html += '<option value="' + escapeHtml(o) + '" ' + isSel + '>' + escapeHtml(disp) + '</option>';
        });
        html += '</optgroup>';
      }
      if (curVal && !positions.includes(curVal)) {
        html += '<option value="' + escapeHtml(curVal) + '" selected>' + escapeHtml(curVal) + '</option>';
      }
      return html;
    };

    const appSelect = document.getElementById('stb-app-subject-group');
    if (appSelect) {
      const cur = appSelect.value;
      appSelect.innerHTML = renderOptions(cur);
    }

    const formSelect = document.getElementById('stb-form-subject-group');
    if (formSelect) {
      const cur = formSelect.value;
      formSelect.innerHTML = renderOptions(cur);
    }
  },

  onAppSubjectGroupChange: function() {
    const subjSelect = document.getElementById('stb-app-subject-group');
    const posInput = document.getElementById('stb-app-position');
    if (!subjSelect || !posInput) return;
    const val = subjSelect.value;
    if (val && (!posInput.value || posInput.value === 'ครูผู้สอน')) {
      if (val.includes('กลุ่มสาระ') || val.includes('ปฐมวัย')) {
        posInput.value = 'ครูผู้สอน';
      } else {
        posInput.value = val;
      }
    }
  },

  renderPositionChartAndStats: function(posCounts, totalStaff) {
    const container = document.getElementById('stb-dept-stats-container');
    const canvas = document.getElementById('stb-dept-chart');
    if (!container || !canvas) return;

    if (!posCounts || Object.keys(posCounts).length === 0) {
      container.innerHTML = '<div class="py-6 text-center text-xs text-slate-400 col-span-full">ไม่มีข้อมูลตำแหน่งในระบบขณะนี้</div>';
      return;
    }

    const labels = Object.keys(posCounts);
    const dataValues = labels.map(k => posCounts[k]);
    const total = totalStaff || dataValues.reduce((a, b) => a + b, 0) || 1;
    const unitText = 'ท่าน';

    if (this.deptChartInstance) {
      try { this.deptChartInstance.destroy(); } catch (e) {}
      this.deptChartInstance = null;
    }

    if (typeof Chart !== 'undefined' && canvas) {
      try {
        const ctx = canvas.getContext('2d');
        this.deptChartInstance = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: dataValues,
              backgroundColor: this.chartColors.slice(0, labels.length),
              borderWidth: 2,
              borderColor: '#ffffff',
              hoverOffset: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: function(context) {
                    const val = context.raw || 0;
                    const pct = ((val / total) * 100).toFixed(1);
                    return ' ' + context.label + ': ' + val + ' ' + unitText + ' (' + pct + '%)';
                  }
                }
              }
            },
            cutout: '62%'
          }
        });
      } catch (e) {
        console.warn('Chart rendering failed gracefully:', e);
      }
    }

    container.innerHTML = labels.map((pos, idx) => {
      const count = posCounts[pos];
      const percent = ((count / total) * 100).toFixed(1);
      const color = this.chartColors[idx % this.chartColors.length];

      return '<div class="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between hover:shadow-md transition-all">' +
        '<div class="flex items-center space-x-2.5 min-w-0 pr-2">' +
          '<span class="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs" style="background-color: ' + color + '"></span>' +
          '<div class="truncate text-xs font-bold text-slate-800" title="' + escapeHtml(pos) + '">' + escapeHtml(pos) + '</div>' +
        '</div>' +
        '<div class="text-right shrink-0">' +
          '<div class="text-xs sm:text-sm font-extrabold text-blue-950">' + count + ' <span class="text-[11px] font-normal text-slate-500">' + unitText + '</span></div>' +
          '<div class="text-[10px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-100 inline-block mt-0.5">' + percent + '%</div>' +
        '</div>' +
      '</div>';
    }).join('');
  },

  submitJobApplication: async function(e) {
    e.preventDefault();
    const btnSubmit = document.getElementById('stb-btn-submit-app');
    const consentCheck = document.getElementById('stb-app-consent-check');
    const citizenRaw = (document.getElementById('stb-app-citizen-id')?.value || '').trim();
    const citizenDigits = citizenRaw.replace(/\D/g, '');
    if (window.SitabutrFormGate) {
      if ((/^\d{13}$/.test(citizenDigits) || !/[a-zA-Z]/.test(citizenRaw)) && !window.SitabutrFormGate.validateThaiId(citizenRaw)) {
        this.showToast('กรุณากรอกเลขประจำตัวประชาชน 13 หลักที่ถูกต้องตามกฎหมาย (หรือเลขหนังสือเดินทางสำหรับชาวต่างชาติ)', false, 'เลขบัตรประชาชนไม่ถูกต้อง');
        document.getElementById('stb-app-citizen-id')?.focus();
        return;
      }
      const cd = window.SitabutrFormGate.checkCooldown('hr_apply', 60);
      if (!cd.allowed) {
        this.showToast('กรุณารออีก ' + cd.waitSeconds + ' วินาที ก่อนส่งใบสมัครอีกครั้ง', false, 'ป้องกันการส่งซ้ำ');
        return;
      }
    }

    //  บังคับติ๊กยินยอม PDPA ก่อน จึงจะบันทึกข้อมูลได้
    if (!consentCheck || !consentCheck.checked) {
      this.showToast('กรุณาทำเครื่องหมายถูกที่ช่อง "การยินยอมให้เปิดเผยข้อมูล (PDPA)" ก่อนส่งใบสมัครงาน', false, 'แจ้งเตือนข้อกำหนด PDPA');
      const pdpaBox = consentCheck?.closest('div');
      if (pdpaBox) {
        pdpaBox.classList.add('ring-2', 'ring-red-500', 'bg-red-50');
        setTimeout(() => pdpaBox.classList.remove('ring-2', 'ring-red-500', 'bg-red-50'), 3000);
      }
      consentCheck?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      consentCheck?.focus();
      return;
    }

    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> <span>กำลังบันทึกข้อมูลและอัปโหลดเข้าไดรฟ์...</span>';
    }

    const resetSubmitBtn = () => {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i class="fa-solid fa-paper-plane"></i> <span>' + (STB_I18N[this.currentLang]?.btn_submit || 'ส่งใบสมัครงาน') + '</span>';
      }
    };

    //  ประมวลผลและแปลงไฟล์แนบทั้งหมดแบบขนาน (Parallel Processing) เพื่อลดเวลาทำงานลงสูงสุด 80%
    const [
      photoFile,
      houseRegFile,
      citizenCardFile,
      licenseFile,
      transcriptFile,
      bankBookFile,
      portfolioFile,
      medCertFile,
      otherDocFile
    ] = await Promise.all([
      this.fileToBase64('stb-app-photo-file'),
      this.fileToBase64('stb-app-house-reg-file'),
      this.fileToBase64('stb-app-citizen-card-file'),
      this.fileToBase64('stb-app-license-file'),
      this.fileToBase64('stb-app-transcript-file'),
      this.fileToBase64('stb-app-bank-book-file'),
      this.fileToBase64('stb-app-portfolio-file'),
      this.fileToBase64('stb-app-med-cert-file'),
      this.fileToBase64('stb-app-other-doc-file')
    ]);

    const houseNo = (document.getElementById('stb-app-addr-house-no')?.value || '').trim();
    const moo = (document.getElementById('stb-app-addr-moo')?.value || '').trim();
    const village = (document.getElementById('stb-app-addr-village')?.value || '').trim();
    const soi = (document.getElementById('stb-app-addr-soi')?.value || '').trim();
    const building = (document.getElementById('stb-app-addr-building')?.value || '').trim();
    const road = (document.getElementById('stb-app-addr-road')?.value || '').trim();
    const subdistrict = (document.getElementById('stb-app-addr-subdistrict')?.value || '').trim();
    const district = (document.getElementById('stb-app-addr-district')?.value || '').trim();
    const province = (document.getElementById('stb-app-addr-province')?.value || '').trim();
    const postcode = (document.getElementById('stb-app-addr-postcode')?.value || '').trim();

    const addrParts = [];
    if (houseNo) addrParts.push(houseNo);
    if (moo && moo !== '-') addrParts.push('หมู่ ' + moo);
    if (village) addrParts.push('หมู่บ้าน' + village);
    if (soi) addrParts.push('ซอย' + soi);
    if (building) addrParts.push(building);
    if (road) addrParts.push('ถ.' + road);
    if (subdistrict) addrParts.push('ต./แขวง' + subdistrict);
    if (district) addrParts.push('อ./เขต' + district);
    if (province) addrParts.push('จ.' + province);
    if (postcode) addrParts.push(postcode);
    const combinedAddress = addrParts.join(' ').trim();

    const appData = {
      position: document.getElementById('stb-app-position').value.trim(),
      department: document.getElementById('stb-app-dept').value,
      subjectGroup: document.getElementById('stb-app-subject-group').value.trim(),
      prefix: document.getElementById('stb-app-prefix').value,
      firstName: document.getElementById('stb-app-firstname').value.trim(),
      lastName: document.getElementById('stb-app-lastname').value.trim(),
      firstNameEn: document.getElementById('stb-app-fn-en').value.trim(),
      lastNameEn: document.getElementById('stb-app-ln-en').value.trim(),
      citizenId: document.getElementById('stb-app-citizen-id').value.trim(),
      passportNo: (document.getElementById('stb-app-passport-no')?.value || '').trim(),
      passportCountry: (document.getElementById('stb-app-passport-country')?.value || '').trim(),
      birthDate: document.getElementById('stb-app-birthdate').value,
      bloodGroup: (document.getElementById('stb-app-blood-group')?.value || '').trim(),
      nationality: (document.getElementById('stb-app-nationality')?.value || '').trim() || 'ไทย',
      race: (document.getElementById('stb-app-race')?.value || '').trim() || 'ไทย',
      religion: (document.getElementById('stb-app-religion')?.value || '').trim() || 'พุทธ',
      maritalStatus: (document.getElementById('stb-app-marital-status')?.value || '').trim() || 'โสด',
      age: document.getElementById('stb-app-age').value.trim(),
      phone: document.getElementById('stb-app-phone').value.trim(),
      email: document.getElementById('stb-app-email').value.trim(),
      address: combinedAddress,
      addressHouseNo: houseNo,
      addressMoo: moo || '-',
      addressVillage: village,
      addressSoi: soi,
      addressBuilding: building,
      addressRoad: road,
      addressSubdistrict: subdistrict,
      addressDistrict: district,
      addressProvince: province,
      addressPostcode: postcode,
      licenseNo: (document.getElementById('stb-app-license-no')?.value || '').trim(),
      licenseIssueDate: (document.getElementById('stb-app-license-issue-date')?.value || '').trim(),
      licenseExpireDate: (document.getElementById('stb-app-license-expire-date')?.value || '').trim(),
      notes: document.getElementById('stb-app-notes').value.trim(),
      pdpaConsent: consentCheck.checked,
      photoFile,
      houseRegFile,
      citizenCardFile,
      licenseFile,
      transcriptFile,
      bankBookFile,
      portfolioFile,
      medCertFile,
      otherDocFile
    };

    //  45-Second Client Request Timeout Protection
    const requestTimeout = setTimeout(() => {
      resetSubmitBtn();
      this.showToast('การส่งข้อมูลใช้เวลานานเกินไป กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง', false, 'แจ้งเตือน Timeout');
    }, 45000);

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          clearTimeout(requestTimeout);
          resetSubmitBtn();
          if (res && res.success) {
            if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('hr_apply');
            this.showToast(res.message, true, 'สมัครงานสำเร็จ');
            this.broadcastRealtimeEvent('NEW_APPLICATION', { name: appData.firstName + ' ' + appData.lastName });
            document.getElementById('stb-job-apply-form').reset();
            this.switchView('dashboard');
            this.loadDashboard();
            if (this.currentUser) this.loadStaff(1, true);
          } else {
            this.showToast(res ? res.message : 'เกิดข้อผิดพลาดในการส่งใบสมัคร', false, 'แจ้งเตือน');
          }
        })
        .withFailureHandler((err) => {
          clearTimeout(requestTimeout);
          resetSubmitBtn();
          this.showToast('ข้อผิดพลาด: ' + err.toString(), false);
        })
        .submitJobApplication(appData);
    }
  },

  debounceStaffSearch: function() {
    clearTimeout(this.searchDebounceTimer);
    this.searchDebounceTimer = setTimeout(() => {
      this.loadStaff(1);
    }, 300);
  },

  loadStaff: function(page = 1, silent = false, callback = null) {
    this.currentPage = page;
    const search = (document.getElementById('stb-staff-search')?.value || this.searchQuery || '').trim();
    const dept = document.getElementById('stb-staff-dept-filter')?.value || this.filterDept || '';
    const status = this.filterStatus || '';

    const tbody = document.getElementById('stb-staff-tbody');
    const table = document.getElementById('stb-staff-table');
    const colCount = table ? (table.querySelectorAll('thead th').length || 7) : 7;
    
    //  แสดงสถานะโหลดเฉพาะเมื่อไม่ได้เป็นการซิงค์เบื้องหลัง (ป้องกันหน้าจอกระพริบ)
    if (!silent && tbody) {
      tbody.innerHTML = '<tr><td colspan="' + colCount + '" class="text-center py-10 text-slate-400"><i class="fa-solid fa-spinner animate-spin text-blue-600 mr-2"></i>กำลังค้นหาข้อมูล...</td></tr>';
    }

    const refreshIcon = document.getElementById('stb-icon-refresh-staff');
    if (refreshIcon) refreshIcon.classList.add('animate-spin');

    if (typeof google === 'undefined' || !google.script || !google.script.run) {
      if (refreshIcon) refreshIcon.classList.remove('animate-spin');
      if (typeof callback === 'function') callback();
      return;
    }

    google.script.run
      .withSuccessHandler((res) => {
        if (refreshIcon) refreshIcon.classList.remove('animate-spin');
        if (res && res.success) {
          this.currentStaffList = res.data || [];
          if (res.allLicenseStaff) {
            this.allLicenseStaffList = res.allLicenseStaff;
          }
          this.renderStaffTable(res.data);
          this.updateStaffPagination(res);
          if (res.departments) {
            this.cachedDepartments = res.departments;
            this.updateDeptSelects(res.departments);
          }
          if (res.groupCounts) {
            this.renderGroupFilterPills(res.groupCounts);
          }
          if (res.positions) {
            this.cachedPositions = res.positions;
            this.updatePositionAndSubjectSelects(res.positions);
          }
          this.updateRealtimeSyncDisplay();
          this.updateLicenseStats(res.data);

          //  ตรวจสอบแจ้งเตือนเมื่อเข้าสู่ระบบ: ถ้าไม่มีรายชื่อไหนใบประกอบวิชาชีพใกล้หมด ไม่ต้องแจ้งเตือน
          if (this.pendingLicenseAlertOnLogin) {
            this.pendingLicenseAlertOnLogin = false;
            setTimeout(() => {
              this.openLicenseAlertModal(true);
            }, 300);
          }

          //  หาก Modal แจ้งเตือนใบประกอบวิชาชีพเปิดอยู่ ให้อัปเดตข้อมูลล่าสุดในตารางทันที
          const licModal = document.getElementById('stb-license-alert-modal');
          if (licModal && licModal.classList.contains('active')) {
            this.renderLicenseAlertModal(this.licenseActiveFilterType || 'all');
          }
        }
        if (typeof callback === 'function') callback();
      })
      .withFailureHandler((err) => {
        if (refreshIcon) refreshIcon.classList.remove('animate-spin');
        if (!silent) {
          this.showToast('โหลดรายชื่อล้มเหลว: ' + err.toString(), false);
        }
        if (typeof callback === 'function') callback();
      })
      .getStaffPaged({ page: this.currentPage, pageSize: this.pageSize, search, department: dept, status });
  },

  //  Safe DOM XSS Escaped Rendering with License Expiration Warning Highlights
  renderStaffTable: function(staffList) {
    const tbody = document.getElementById('stb-staff-tbody');
    if (!tbody) return;
    const table = document.getElementById('stb-staff-table');
    const colCount = table ? (table.querySelectorAll('thead th').length || 7) : 7;

    // อัปเดตสถิติสถานะใบอนุญาต
    this.updateLicenseStats(staffList);

    // กรองเฉพาะผู้ที่ใบอนุญาตใกล้หมดอายุ หรือหมดอายุแล้ว หากเปิดโหมดกรอง
    let displayList = staffList || [];
    if (this.licenseFilterOnly) {
      displayList = displayList.filter(s => {
        const info = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
        return info.status === 'expired' || info.status === 'warning';
      });
    }

    if (!displayList || displayList.length === 0) {
      const msg = this.licenseFilterOnly ? 'ไม่พบบุคลากรที่ใบประกอบวิชาชีพใกล้หมดอายุในหน้านี้' : 'ไม่พบข้อมูลตามเงื่อนไขที่ระบุ';
      tbody.innerHTML = '<tr><td colspan="' + colCount + '" class="text-center py-10 text-slate-400 font-medium">' + msg + '</td></tr>';
      return;
    }

    tbody.innerHTML = displayList.map((s) => {
      const isApp = Boolean(s.isApplicant || (s.status && (s.status.includes('ผู้สมัคร') || s.status.includes('รอการ') || s.status.includes('รอพิจารณา'))));
      const safeId = escapeHtml(s.staffId);
      const safeName = escapeHtml(s.fullName);
      const safePos = escapeHtml(s.position);
      const safeDept = escapeHtml(getDeptDisplayName(s.department, this.currentLang) || s.department);
      const safePhone = escapeHtml(s.phone);

      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      let rowHighlightClass = 'hover:bg-blue-50/40 transition-colors';
      let nameHighlight = '<span>' + safeName + '</span>';

      if (lic.status === 'expired') {
        rowHighlightClass = 'bg-rose-50/75 border-l-4 border-rose-500 hover:bg-rose-100/70 transition-colors';
        nameHighlight = '<span class="text-rose-900 font-extrabold bg-rose-100/80 px-2 py-0.5 rounded-lg border border-rose-200 inline-block shadow-2xs">' + safeName + '</span>';
      } else if (lic.status === 'warning') {
        rowHighlightClass = 'bg-amber-50/75 border-l-4 border-amber-500 hover:bg-amber-100/70 transition-colors';
        nameHighlight = '<span class="text-amber-900 font-bold bg-amber-100/80 px-2 py-0.5 rounded-lg border border-amber-200 inline-block shadow-2xs">' + safeName + '</span>';
      }

      const hoverItems = escapeHtml(JSON.stringify([
        'รหัสประจำตัว: ' + (s.staffId || '-'),
        'ตำแหน่ง: ' + (s.position || '-'),
        'กลุ่มงาน/ฝ่าย: ' + (s.department || '-'),
        'เบอร์โทร: ' + (s.phone || '-'),
        'อีเมล: ' + (s.email || '-'),
        'ใบประกอบวิชาชีพ: ' + (s.licenseNo || '-') + (s.licenseExpireDate ? ' (หมดอายุ ' + s.licenseExpireDate + ')' : ''),
        'สถานะ: ' + (s.status || 'ปฏิบัติงาน')
      ]));

      return '<tr class="' + rowHighlightClass + '">' +
        '<td class="py-3.5 px-4 font-mono font-bold text-sky-800" data-label="รหัสพนักงาน">' +
          '<span class="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900">' + safeId + '</span>' +
        '</td>' +
        '<td class="py-3.5 px-4 font-bold text-slate-900" data-label="ชื่อ - นามสกุล" data-hover-title="' + safeName + '" data-hover-items="' + hoverItems + '" style="cursor:help;">' +
          '<div>' + nameHighlight + '</div>' +
        '</td>' +
        '<td class="py-3.5 px-4 text-slate-600 font-medium" data-label="ตำแหน่ง">' + safePos + '</td>' +
        '<td class="py-3.5 px-4" data-label="กลุ่มงาน / ฝ่าย"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200">' + safeDept + '</span></td>' +
        '<td class="py-3.5 px-4 text-slate-600" data-label="เบอร์โทรศัพท์">' + safePhone + '</td>' +
        '<td class="py-3.5 px-4 text-center space-x-1" data-label="การจัดการ">' +
          '<button onclick="STB_APP.openReportViewerInNewTab(\'' + safeId + '\')" class="text-emerald-700 hover:text-emerald-900 font-bold text-xs bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 rounded-lg shadow-xs transition-all" title="พิมพ์รายงานประวัติ A4 (เปิดแท็บใหม่ ระยะขอบ 1 ซม. 4 ด้าน)">' +
            '<i class="fa-solid fa-print mr-1"></i> พิมพ์ A4' +
          '</button>' +
          '<button onclick="STB_APP.openDocViewerModal(\'' + safeId + '\')" class="text-indigo-700 hover:text-indigo-900 font-bold text-xs bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-1.5 rounded-lg shadow-xs" title="ดูเอกสารแนบรายบุคคล (PDF Viewer)">' +
            '<i class="fa-solid fa-file-lines mr-1"></i> เอกสาร' +
          '</button>' +
          '<button onclick="STB_APP.openEditAndReviewModal(\'' + safeId + '\')" class="text-blue-700 hover:text-blue-900 font-bold text-xs bg-white border border-blue-200 px-2 py-1.5 rounded-lg shadow-xs hover:bg-blue-50" title="' + (isApp ? 'ย้อนดูและแก้ไขใบสมัครงาน' : 'แก้ไขข้อมูลครู') + '">' +
            '<i class="fa-solid fa-pen-to-square mr-1"></i> ' + (isApp ? 'แก้ไขใบสมัคร' : 'แก้ไข') +
          '</button>' +
          (isApp ? '<button onclick="STB_APP.approveApplicant(\'' + safeId + '\', \'' + escapeHtml(s.department || '') + '\')" class="text-emerald-700 hover:text-emerald-900 font-bold text-xs bg-emerald-50 border border-emerald-200 px-2 py-1.5 rounded-lg shadow-xs hover:bg-emerald-100" title="อนุมัติรับเข้าเป็นบุคลากร">' +
            '<i class="fa-solid fa-check-circle mr-1"></i> อนุมัติรับเข้า' +
          '</button>' : '') +
          '<button onclick="STB_APP.openDeleteModal(\'' + safeId + '\')" class="text-red-600 hover:text-red-800 font-bold text-xs bg-white border border-red-200 px-2 py-1.5 rounded-lg shadow-xs hover:bg-red-50" title="ลบข้อมูล (เลขรหัสจะถูกนำกลับมาวนใช้ใหม่ได้)">' +
            '<i class="fa-solid fa-trash-can mr-1"></i> ลบ' +
          '</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  },

  //  ฟังก์ชันแปลงลิงก์รูปภาพ Drive / Direct URL ให้แสดงผลได้ 100%
  resolveDirectImageUrl: function(url) {
    if (!url) return '';
    url = String(url).trim();
    if (url.includes('=IMAGE(')) {
      const match = url.match(/"([^"]+)"/);
      if (match) url = match[1];
    }
    const driveMatch = url.match(/[-\w]{25,50}/);
    if (driveMatch && (url.includes('drive.google.com') || url.includes('lh3.googleusercontent.com') || !url.includes('http'))) {
      return 'https://lh3.googleusercontent.com/d/' + driveMatch[0];
    }
    return url;
  },

  //  ฟังก์ชันคำนวณอายุจากสตริงวันเกิด
  calculateAgeFromBirthDate: function(birthDateStr) {
    if (!birthDateStr) return '-';
    let y = 0, m = 0, d = 0;
    if (birthDateStr.includes('-')) {
      const parts = birthDateStr.split('-');
      y = parseInt(parts[0], 10);
      m = parseInt(parts[1], 10) - 1;
      d = parseInt(parts[2], 10);
    } else if (birthDateStr.includes('/')) {
      const parts = birthDateStr.split('/');
      d = parseInt(parts[0], 10);
      m = parseInt(parts[1], 10) - 1;
      y = parseInt(parts[2], 10);
    }
    if (y > 2400) y -= 543;
    if (y < 1900 || isNaN(y)) return '-';
    const birth = new Date(y, m, d);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const mDiff = now.getMonth() - birth.getMonth();
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < birth.getDate())) {
      age--;
    }
    return age > 0 ? String(age) : '-';
  },

  //  ฟังก์ชันสร้างเอกสาร HTML สำหรับพิมพ์ A4 (ระยะขอบ 1 ซม. 4 ด้าน และตรวจรูปภาพ/ข้อความครบถ้วน)
  generateA4ReportHtml: function(staff) {
    const isApplicant = staff.status && (staff.status.includes('ผู้สมัคร') || staff.status.includes('รอการ'));
    let targetPhoto = staff.photoUrl || staff.documents?.photo || '';
    if (!targetPhoto && staff.startDate && (staff.startDate.includes('thumbnail') || staff.startDate.includes('drive.google'))) {
      targetPhoto = staff.startDate;
    }
    const photoSrc = this.resolveDirectImageUrl(targetPhoto) || '../../assets/school-logo.png';
    const enName = [staff.firstNameEn, staff.lastNameEn].filter(Boolean).join(' ').trim() || '-';
    const dynamicAge = this.calculateAgeFromBirthDate(staff.birthDate);
    const calculatedAge = (dynamicAge && dynamicAge !== '-') ? dynamicAge : (staff.age || '-');
    const bankDisplay = staff.bankAccount ? (staff.bankAccount.startsWith('http') ? 'มีไฟล์แนบสมุดบัญชีในระบบ' : escapeHtml(staff.bankAccount)) : '-';
    const rawNotes = (staff.notes && staff.notes.trim()) ? staff.notes.trim() : '';
    const notesDisplay = (rawNotes && rawNotes !== '-' && rawNotes !== 'เพชรเกษม') ? escapeHtml(rawNotes) : 'ไม่มีข้อความแนะนำตัวเพิ่มเติม';

    //  ข้อมูลหนังสือเดินทาง (Passport)
    const passportNo = (staff.passportNo || '').trim();
    const passportCountry = (staff.passportCountry || '').trim();
    let passportDisplay = '-';
    if (passportNo) {
      passportDisplay = escapeHtml(passportNo) + (passportCountry ? ' (' + escapeHtml(passportCountry) + ')' : '');
    }

    //  ข้อมูลใบอนุญาตประกอบวิชาชีพครู (เลขที่, วันออก, วันหมดอายุ)
    const licNo = (staff.licenseNo || '').trim();
    const licIssue = (staff.licenseIssueDate || '').trim();
    const licExp = (staff.licenseExpireDate || '').trim();
    let licenseDisplay = licNo ? escapeHtml(licNo) : '-';
    const licMeta = [];
    if (licIssue) licMeta.push('ออกเมื่อ: ' + escapeHtml(licIssue));
    if (licExp) licMeta.push('หมดอายุ: ' + escapeHtml(licExp));
    if (licMeta.length > 0) {
      licenseDisplay += ' <span style="color: #64748b; font-size: 8.5pt;">(' + licMeta.join(' | ') + ')</span>';
    }

    //  ร้อยเรียงที่อยู่ 10 ช่องคอลัมน์มาตรฐาน
    const d = staff.addressDetails || {};
    const addrComponents = [];
    if (d.houseNo) addrComponents.push('เลขที่ ' + d.houseNo);
    if (d.moo && d.moo !== '-') addrComponents.push('หมู่ ' + d.moo);
    if (d.village) addrComponents.push('หมู่บ้าน' + d.village);
    if (d.soi) addrComponents.push('ซอย' + d.soi);
    if (d.building) addrComponents.push('อาคาร/ชั้น ' + d.building);
    if (d.road) addrComponents.push('ถ.' + d.road);
    if (d.subdistrict) addrComponents.push('ต./แขวง' + d.subdistrict);
    if (d.district) addrComponents.push('อ./เขต' + d.district);
    if (d.province) addrComponents.push('จ.' + d.province);
    if (d.postcode) addrComponents.push(d.postcode);
    const fullFormattedAddress = addrComponents.length > 0 ? addrComponents.join(' ') : (staff.address || '-');

    //  ตรวจสอบเฉพาะไฟล์ที่มีการอัปโหลดจริง (ต้องเป็น URL http/https หรือ Drive หรือ Data URI)
    const isUploadedDoc = (url) => {
      if (!url || typeof url !== 'string') return false;
      const s = url.trim();
      return (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:') || s.includes('drive.google.com') || s.includes('lh3.googleusercontent.com')) &&
             !s.includes('school-logo.png');
    };

    const hasDoc = (key) => {
      if (!staff.documents) return false;
      const val = staff.documents[key] || staff.documents[key.toLowerCase()];
      return !!(val === true || (typeof val === 'string' && val.length > 0 && !val.includes('school-logo.png')));
    };

    const docs = [
      { name: 'รูปถ่ายหน้าตรง / ประจำตัว', has: !!(photoSrc && !photoSrc.includes('school-logo.png')) },
      { name: 'สำเนาทะเบียนบ้าน', has: hasDoc('house_reg') || hasDoc('houseReg') || isUploadedDoc(staff.documents?.houseReg) },
      { name: 'สำเนาบัตรประจำตัวประชาชน', has: hasDoc('citizen_card') || hasDoc('citizenCard') || isUploadedDoc(staff.documents?.citizenCard) },
      { name: 'สำเนาใบประกอบวิชาชีพครู', has: hasDoc('license') || isUploadedDoc(staff.licenseDoc || staff.documents?.license) },
      { name: 'สำเนาวุฒิการศึกษา / Transcript', has: hasDoc('transcript') || isUploadedDoc(staff.transcriptUrl || staff.documents?.transcript) },
      { name: 'สำเนาหน้าสมุดบัญชีธนาคาร', has: hasDoc('bank_book') || hasDoc('bankBook') || isUploadedDoc(staff.documents?.bankBook) },
      { name: 'แฟ้มสะสมผลงาน (Portfolio)', has: hasDoc('portfolio') || isUploadedDoc(staff.portfolioUrl || staff.documents?.portfolio) },
      { name: 'ใบรับรองแพทย์', has: hasDoc('med_cert') || hasDoc('medCert') || isUploadedDoc(staff.medCertUrl || staff.documents?.medCert) },
      { name: 'เอกสารหลักฐานอื่นๆ', has: hasDoc('other_doc') || hasDoc('other') || isUploadedDoc(staff.docImage || staff.documents?.other) }
    ];

    const docRows = docs.map(d => 
      '<div style="padding: 4px 6px; background: ' + (d.has ? '#ecfdf5' : '#f8fafc') + '; border: 1px solid ' + (d.has ? '#a7f3d0' : '#e2e8f0') + '; border-radius: 4px; color: ' + (d.has ? '#065f46' : '#64748b') + ';">' +
        '<span style="font-weight: 700;">' + (d.has ? '' : '') + '</span> ' + escapeHtml(d.name) +
      '</div>'
    ).join('');

    const styles = [
      '@page { size: A4 portrait; margin: 8mm; }',
      '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }',
      'body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, Noto Sans SC, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #0f172a; line-height: 1.35; font-size: 9.5pt; }',
      '.no-print { position: sticky; top: 0; background: #1e293b; color: #ffffff; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 999; }',
      '.btn-print { background: #2563eb; color: #ffffff; border: none; padding: 8px 18px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px; }',
      '.btn-close { background: #475569; color: #ffffff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 13px; cursor: pointer; }',
      '.a4-wrapper { display: flex; justify-content: center; padding: 20px 10px; }',
      '.a4-page { width: 210mm; min-height: 297mm; padding: 10mm; background: #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.08); border-radius: 4px; position: relative; }',
      '@media print { body { background: transparent !important; } .no-print { display: none !important; } .a4-wrapper { padding: 0 !important; } .a4-page { width: 100% !important; min-height: auto !important; padding: 0 !important; box-shadow: none !important; border-radius: 0 !important; } }'
    ].join('\n');

    let cleanReligion = String(staff.religion || '').trim();
    if (!cleanReligion || cleanReligion.startsWith('http') || cleanReligion.includes('drive.google') || cleanReligion.includes('thumbnail')) {
      cleanReligion = '-';
    }
    let cleanMarital = String(staff.maritalStatus || '').trim();
    if (!cleanMarital || cleanMarital.startsWith('http') || cleanMarital.includes('drive.google') || cleanMarital.includes('thumbnail')) {
      cleanMarital = '-';
    }

    return '<' + '!DOCTYPE html>\n' +
      '<' + 'html lang="th">\n' +
      '<' + 'head>\n' +
      '  <' + 'meta charset="UTF-8">\n' +
      '  <' + 'meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '  <' + 'title>พิมพ์รายงาน A4 - ' + escapeHtml(staff.staffId) + ' ' + escapeHtml(staff.fullName) + '<' + '/title>\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '  <' + 'link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">\n' +
      '  <' + 'link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">\n' +
      '  <' + 'style>\n' + styles + '\n  <' + '/style>\n' +
      '<' + '/head>\n' +
      '<' + 'body>\n' +
      '  <div class="no-print">\n' +
      '    <div style="display: flex; align-items: center; gap: 10px;">\n' +
      '      <i class="fa-solid fa-file-invoice" style="font-size: 18px; color: #38bdf8;"></i>\n' +
      '      <span style="font-weight: 700; font-size: 14px;">รายงานประวัติ A4 (ระยะขอบ 1 ซม. 4 ด้าน): ' + escapeHtml(staff.staffId) + ' - ' + escapeHtml(staff.fullName) + '</span>\n' +
      '    </div>\n' +
      '    <div style="display: flex; gap: 8px;">\n' +
      '      <button class="btn-print" onclick="window.print()"><i class="fa-solid fa-print"></i> สั่งพิมพ์เอกสาร (Print / PDF)</button>\n' +
      '      <button class="btn-close" onclick="window.close()"> ปิดแท็บ</button>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '  <div class="a4-wrapper">\n' +
      '    <div class="a4-page">\n' +
      '      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0369a1; padding-bottom: 8px; margin-bottom: 10px;">\n' +
      '        <div style="display: flex; align-items: center; gap: 12px;">\n' +
      '          <img src="../../assets/school-logo.png" alt="ตราโรงเรียน" style="width: 55px; height: 55px; object-fit: contain;">\n' +
      '          <div>\n' +
      '            <div style="font-size: 14.5pt; font-weight: 800; color: #0f172a; line-height: 1.2;">โรงเรียนสีตบุตรบำรุง (Sitabutr Bamrung School)</div>\n' +
      '            <div style="font-size: 10.5pt; font-weight: 700; color: #0369a1;">' + (isApplicant ? 'แบบฟอร์มประวัติและใบสมัครงานบุคลากร' : 'แบบฟอร์มประวัติบุคลากรครูประจำการ') + '</div>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '        <div style="text-align: right;">\n' +
      '          <div style="font-size: 8.5pt; color: #64748b; font-weight: 600;">รหัสพนักงาน (Staff ID)</div>\n' +
      '          <div style="font-size: 13pt; font-weight: 800; font-family: monospace; color: #0369a1; border: 1.5px solid #0369a1; padding: 2px 10px; border-radius: 6px; display: inline-block; background: #f0f9ff;">' + escapeHtml(staff.staffId) + '</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <div style="display: flex; gap: 12px; margin-bottom: 10px; align-items: stretch;">\n' +
      '        <div style="width: 110px; height: 135px; border: 1.5px solid #cbd5e1; border-radius: 8px; overflow: hidden; padding: 2px; flex-shrink: 0; text-align: center; background: #f8fafc; display: flex; align-items: center; justify-content: center;">\n' +
      '          <img src="' + photoSrc + '" referrerpolicy="no-referrer" onerror="this.src=\'../../assets/school-logo.png\'" style="width: 100%; height: 100%; object-fit: cover; border-radius: 6px;">\n' +
      '        </div>\n' +
      '        <div style="flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; font-size: 9.5pt; background: #f8fafc; padding: 10px 14px; border-radius: 8px; border: 1px solid #e2e8f0;">\n' +
      '          <div><strong>ชื่อ - นามสกุล:</strong> ' + escapeHtml(staff.fullName) + '</div>\n' +
      '          <div><strong>ชื่อ-สกุล (English):</strong> ' + escapeHtml(enName) + '</div>\n' +
      '          <div><strong>ตำแหน่ง:</strong> ' + escapeHtml(staff.position || '-') + '</div>\n' +
      '          <div><strong>กลุ่มงาน / ฝ่าย:</strong> ' + escapeHtml(staff.department || '-') + '</div>\n' +
      '          <div><strong>เลขประจำตัวประชาชน:</strong> <span style="font-family: monospace; font-weight: 600;">' + escapeHtml(staff.citizenId || '-') + '</span></div>\n' +
      '          <div><strong>หนังสือเดินทาง:</strong> <span style="font-family: monospace; font-weight: 600;">' + passportDisplay + '</span></div>\n' +
      '          <div><strong>วันเกิด:</strong> ' + escapeHtml(staff.birthDate || '-') + ' (อายุ ' + escapeHtml(calculatedAge) + ' ปี)</div>\n' +
      '          <div><strong>กรุ๊ปเลือด:</strong> ' + escapeHtml(staff.bloodGroup || '-') + '</div>\n' +
      '          <div><strong>สัญชาติ / เชื้อชาติ:</strong> ' + escapeHtml((staff.nationality || '-') + ' / ' + (staff.race || '-')) + '</div>\n' +
      '          <div><strong>ศาสนา / สถานภาพ:</strong> ' + escapeHtml(cleanReligion + ' / ' + cleanMarital) + '</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <div style="margin-bottom: 10px;">\n' +
      '        <div style="font-size: 10pt; font-weight: 700; color: #0369a1; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; margin-bottom: 4px;">1. ข้อมูลการติดต่อและประวัติการศึกษา</div>\n' +
      '        <table style="width: 100%; border-collapse: collapse; font-size: 9pt;">\n' +
      '          <tr>\n' +
      '            <td style="padding: 3px 0; width: 50%;"><strong>หมายเลขโทรศัพท์:</strong> <span style="font-family: monospace; font-weight: 600;">' + escapeHtml(staff.phone || '-') + '</span></td>\n' +
      '            <td style="padding: 3px 0; width: 50%;"><strong>อีเมล:</strong> ' + escapeHtml(staff.email || '-') + '</td>\n' +
      '          </tr>\n' +
      '          <tr><td colspan="2" style="padding: 3px 0;"><strong>ที่อยู่ปัจจุบัน:</strong> ' + escapeHtml(fullFormattedAddress) + '</td></tr>\n' +
      '          <tr>\n' +
      '            <td style="padding: 3px 0;"><strong>วุฒิการศึกษา:</strong> ' + escapeHtml(staff.education || '-') + '</td>\n' +
      '            <td style="padding: 3px 0;"><strong>เลขที่ใบอนุญาตประกอบวิชาชีพ:</strong> ' + licenseDisplay + '</td>\n' +
      '          </tr>\n' +
      '          <tr>\n' +
      '            <td style="padding: 3px 0;"><strong>เลขบัตรประกันสังคม:</strong> ' + escapeHtml(staff.ssoNo || '-') + '</td>\n' +
      '            <td style="padding: 3px 0;"><strong>บัญชีเงินฝากธนาคาร:</strong> ' + bankDisplay + '</td>\n' +
      '          </tr>\n' +
      '          <tr><td colspan="2" style="padding: 3px 0;"><strong>วันเริ่มปฏิบัติงาน / วันที่ยื่น:</strong> ' + ((staff.startDate && !staff.startDate.startsWith('http') && !staff.startDate.includes('drive.google') && !staff.startDate.includes('thumbnail')) ? escapeHtml(staff.startDate) : '-') + '</td></tr>\n' +
      '        </table>\n' +
      '      </div>\n' +
      '      <div style="margin-bottom: 10px;">\n' +
      '        <div style="font-size: 10pt; font-weight: 700; color: #0369a1; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; margin-bottom: 4px;">2. สถานะเอกสารหลักฐานและไฟล์แนบในระบบ</div>\n' +
      '        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; font-size: 8pt;">\n' +
      '          ' + docRows + '\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <div style="margin-bottom: 12px;">\n' +
      '        <div style="font-size: 10pt; font-weight: 700; color: #0369a1; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; margin-bottom: 4px;">3. ข้อความแนะนำตัวและประสบการณ์ทำงาน</div>\n' +
      '        <div style="font-size: 8.5pt; background: #f8fafc; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0; min-height: 36px; white-space: pre-wrap;">' + notesDisplay + '</div>\n' +
      '      </div>\n' +
      '      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 14px; padding-top: 8px; border-top: 1.5px dashed #cbd5e1; font-size: 9pt; text-align: center;">\n' +
      '        <div>\n' +
      '          <div style="margin-bottom: 30px;">ลงชื่อ..............................................................ผู้สมัคร / เจ้าของประวัติ</div>\n' +
      '          <div>( ' + escapeHtml(staff.fullName) + ' )</div>\n' +
      '          <div style="font-size: 8pt; color: #64748b; margin-top: 2px;">วันที่ ........ / ........ / ................</div>\n' +
      '        </div>\n' +
      '        <div>\n' +
      '          <div style="margin-bottom: 30px;">ลงชื่อ..............................................................ผู้ตรวจหลักฐาน / ฝ่ายบุคคล</div>\n' +
      '          <div>( .............................................................. )</div>\n' +
      '          <div style="font-size: 8pt; color: #64748b; margin-top: 2px;">ตำแหน่ง ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '<' + '/body>\n' +
      '<' + '/html>';
  },

  //  เปิดพิมพ์รายงาน A4 ในแท็บใหม่ (Standalone Top-Level Window พร้อมดึงรูปภาพจากไดรฟ์ 16bh0VqRFc0VwhgPEJCosPz9CuUoa-zVw และอัปเดตไฟล์แนบสด)
  openReportViewerInNewTab: function(staffId) {
    let staff = (this.currentStaffList || []).find(s => s.staffId === staffId);
    if (!staff && this.allLicenseStaffList) {
      staff = this.allLicenseStaffList.find(s => s.staffId === staffId);
    }
    if (!staff) return;

    // เปิดหน้าต่างใหม่ทันทีเพื่อป้องกัน Browser Popup Blocker บล็อก
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write('<!DOCTYPE html><html><head><title>กำลังจัดเตรียมเอกสาร A4...</title><meta charset="utf-8"><style>body{font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, Noto Sans SC, sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#0369a1;font-size:16px;}</style></head><body><div style="text-align:center;"><div style="margin-bottom:12px;font-weight:bold;font-size:18px;"> กำลังจัดเตรียมเอกสารรายงาน A4...</div><div style="font-size:13px;color:#64748b;">กำลังดึงรูปถ่ายจากโฟลเดอร์ 16bh0VqRFc0VwhgPEJCosPz9CuUoa-zVw และตรวจสอบสถานะไฟล์แนบล่าสุด (รหัส ' + escapeHtml(staff.staffId) + ' | ' + escapeHtml(staff.fullName) + ')</div></div></body></html>');
    }

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success) {
            if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('hr_apply');
            if (res.photoUrl) staff.photoUrl = res.photoUrl;
            if (res.documents) staff.documents = res.documents;
          }
          const htmlContent = this.generateA4ReportHtml(staff);
          if (printWindow && !printWindow.closed) {
            printWindow.document.open();
            printWindow.document.write(htmlContent);
            printWindow.document.close();
          }
        })
        .withFailureHandler(() => {
          const htmlContent = this.generateA4ReportHtml(staff);
          if (printWindow && !printWindow.closed) {
            printWindow.document.open();
            printWindow.document.write(htmlContent);
            printWindow.document.close();
          }
        })
        .getStaffPhotoAndDocuments(staff.staffId, staff.citizenId, staff.firstName, staff.lastName);
    } else {
      const htmlContent = this.generateA4ReportHtml(staff);
      if (printWindow && !printWindow.closed) {
        printWindow.document.open();
        printWindow.document.write(htmlContent);
        printWindow.document.close();
      }
    }
  },

  //  พรีวิวรายงาน A4 ใน Modal (รองรับทั้งดูในหน้าและสั่งเปิดแท็บใหม่)
  openReportViewerModal: function(staffId) {
    this.openReportViewerInNewTab(staffId);
  },

  closeReportModal: function() {
    const modal = document.getElementById('stb-report-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
    }
  },

  syncEditModalValuesToStaffObject: function(staffId) {
    let staff = (this.currentStaffList || []).find(s => s.staffId === staffId);
    if (!staff && this.allLicenseStaffList) {
      staff = this.allLicenseStaffList.find(s => s.staffId === staffId);
    }
    if (!staff) return;

    const getVal = (id) => {
      const el = document.getElementById(id);
      return el ? el.value.trim() : '';
    };

    const title = getVal('stb-form-title');
    const first = getVal('stb-form-first-name');
    const last = getVal('stb-form-last-name');
    if (first || last) {
      staff.title = title || staff.title;
      staff.firstName = first || staff.firstName;
      staff.lastName = last || staff.lastName;
      staff.fullName = [title, first, last].filter(Boolean).join(' ');
    }

    const firstEn = getVal('stb-form-first-name-en');
    const lastEn = getVal('stb-form-last-name-en');
    if (firstEn || lastEn) {
      staff.firstNameEn = firstEn;
      staff.lastNameEn = lastEn;
    }

    const pos = getVal('stb-form-position');
    if (pos) staff.position = pos;

    const dept = getVal('stb-form-department');
    if (dept) staff.department = dept;

    const citId = getVal('stb-form-citizen-id');
    if (citId) staff.citizenId = citId;

    const passNo = getVal('stb-form-passport-no');
    if (passNo) staff.passportNo = passNo;

    const bDate = getVal('stb-form-birthdate');
    if (bDate) {
      staff.birthDate = bDate;
      staff.age = this.calculateAgeFromBirthDate(bDate);
    }

    const phone = getVal('stb-form-phone');
    if (phone) staff.phone = phone;

    const email = getVal('stb-form-email');
    if (email) staff.email = email;

    const blood = getVal('stb-form-blood-group');
    if (blood) staff.bloodGroup = blood;

    const nation = getVal('stb-form-nationality');
    if (nation) staff.nationality = nation;

    const race = getVal('stb-form-race');
    if (race) staff.race = race;

    const religion = getVal('stb-form-religion');
    if (religion) staff.religion = religion;

    const marital = getVal('stb-form-marital-status');
    if (marital) staff.maritalStatus = marital;

    const edu = getVal('stb-form-education');
    if (edu) staff.education = edu;

    const licNo = getVal('stb-form-license-no');
    if (licNo) staff.licenseNo = licNo;

    const licIss = getVal('stb-form-license-issue-date');
    if (licIss) staff.licenseIssueDate = licIss;

    const licExp = getVal('stb-form-license-expire-date');
    if (licExp) staff.licenseExpireDate = licExp;

    const sso = getVal('stb-form-sso-no');
    if (sso) staff.ssoNo = sso;

    const bank = getVal('stb-form-bank');
    if (bank) staff.bankAccount = bank;

    const notes = getVal('stb-form-notes');
    if (notes) staff.notes = notes;

    staff.addressDetails = {
      houseNo: getVal('stb-form-addr-house-no'),
      moo: getVal('stb-form-addr-moo'),
      village: getVal('stb-form-addr-village'),
      soi: getVal('stb-form-addr-soi'),
      building: getVal('stb-form-addr-building'),
      road: getVal('stb-form-addr-road'),
      subdistrict: getVal('stb-form-addr-subdistrict'),
      district: getVal('stb-form-addr-district'),
      province: getVal('stb-form-addr-province'),
      postcode: getVal('stb-form-addr-postcode')
    };
  },

  openReportViewerFromEditModal: function() {
    if (this.currentEditingStaffId) {
      this.syncEditModalValuesToStaffObject(this.currentEditingStaffId);
      this.openReportViewerInNewTab(this.currentEditingStaffId);
    }
  },

  openDocViewerModal: function(staffId) {
    let staff = (this.currentStaffList || []).find(s => s.staffId === staffId);
    if (!staff && this.allLicenseStaffList) {
      staff = this.allLicenseStaffList.find(s => s.staffId === staffId);
    }
    const modal = document.getElementById('stb-doc-modal');
    const nameLabel = document.getElementById('stb-doc-modal-staff-name');
    const container = document.getElementById('stb-doc-list-container');
    if (!modal || !container) return;

    if (nameLabel) {
      nameLabel.textContent = staff ? ('รหัสพนักงาน: ' + staff.staffId + ' | ชื่อ: ' + staff.fullName + ' | ตำแหน่ง: ' + staff.position) : ('รหัส: ' + staffId);
    }

    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';

    // แสดงสถานะกำลังค้นหาไฟล์ใน Google Drive
    container.innerHTML = '<div class="py-12 text-center text-slate-500">' +
      '<div class="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 text-xl border border-blue-200 shadow-2xs">' +
        '<i class="fa-solid fa-spinner animate-spin"></i>' +
      '</div>' +
      '<div class="font-bold text-sm text-slate-800">กำลังค้นหาเอกสารทั้งหมดใน Google Drive...</div>' +
      '<div class="text-xs text-slate-400 mt-1">ค้นหาในโฟลเดอร์เอกสารและรูปถ่ายประจำตัว</div>' +
    '</div>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success && res.documents && res.documents.length > 0) {
            this.renderDriveDocItems(res.documents);
          } else {
            this.renderDocViewerFallback(staff);
          }
        })
        .withFailureHandler((err) => {
          this.renderDocViewerFallback(staff);
        })
        .getStaffDocuments(staffId);
    } else {
      this.renderDocViewerFallback(staff);
    }
  },

  renderDriveDocItems: function(docs) {
    const container = document.getElementById('stb-doc-list-container');
    if (!container) return;

    container.innerHTML = docs.map(d => {
      const safeViewUrl = escapeHtml(d.viewUrl);
      const safeDownloadUrl = escapeHtml(d.downloadUrl);
      const safeLabel = escapeHtml(d.label);
      const safeName = escapeHtml(d.name);

      return '<div class="p-3.5 bg-white hover:bg-blue-50/50 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between transition-all">' +
        '<div class="flex items-center space-x-3 min-w-0 pr-3">' +
          '<div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-base shrink-0 border border-slate-200 shadow-xs">' +
            '<i class="fa-solid ' + d.icon + '"></i>' +
          '</div>' +
          '<div class="min-w-0">' +
            '<div class="text-xs font-bold text-slate-900">' + safeLabel + '</div>' +
            '<div class="text-[11px] text-slate-500 truncate mt-0.5" title="' + safeName + '">' + safeName + '</div>' +
            '<div class="text-[10px] text-slate-400 mt-0.5">' + d.sizeText + ' • อัปเดต: ' + d.updated + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="shrink-0 flex items-center space-x-1.5">' +
          '<a href="' + safeViewUrl + '" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs flex items-center space-x-1.5 transition-all" title="เปิดดูไฟล์เต็มจอในแท็บใหม่">' +
            '<i class="fa-solid fa-arrow-up-right-from-square"></i>' +
            '<span>เปิดดูไฟล์</span>' +
          '</a>' +
          '<a href="' + safeDownloadUrl + '" target="_blank" rel="noopener noreferrer" class="p-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs shadow-xs transition-all" title="ดาวน์โหลดไฟล์">' +
            '<i class="fa-solid fa-download"></i>' +
          '</a>' +
        '</div>' +
      '</div>';
    }).join('');
  },

  renderDocViewerFallback: function(staff) {
    const container = document.getElementById('stb-doc-list-container');
    if (!container) return;

    const dict = STB_I18N[this.currentLang] || STB_I18N.th;
    const docItems = [
      { key: 'photo', label: dict.doc_photo, icon: 'fa-camera text-sky-600', url: staff?.photoUrl || staff?.documents?.photo },
      { key: 'houseReg', label: dict.doc_house_reg, icon: 'fa-house-chimney text-cyan-600', url: staff?.documents?.houseReg },
      { key: 'citizenCard', label: dict.doc_citizen, icon: 'fa-id-card text-indigo-600', url: staff?.documents?.citizenCard },
      { key: 'license', label: dict.doc_license, icon: 'fa-certificate text-amber-600', url: staff?.licenseDoc || staff?.documents?.license },
      { key: 'transcript', label: dict.doc_transcript, icon: 'fa-graduation-cap text-emerald-600', url: staff?.transcriptUrl || staff?.documents?.transcript },
      { key: 'bankBook', label: dict.doc_bank, icon: 'fa-building-columns text-teal-600', url: staff?.documents?.bankBook },
      { key: 'portfolio', label: dict.doc_portfolio, icon: 'fa-folder-open text-orange-600', url: staff?.portfolioUrl || staff?.documents?.portfolio },
      { key: 'medCert', label: dict.doc_medcert, icon: 'fa-file-medical text-rose-600', url: staff?.medCertUrl || staff?.documents?.medCert },
      { key: 'other', label: dict.doc_other, icon: 'fa-paperclip text-purple-600', url: staff?.docImage || staff?.documents?.other }
    ].filter(d => d.url && String(d.url).startsWith('http'));

    if (docItems.length === 0) {
      container.innerHTML = '<div class="py-12 text-center text-slate-400 font-medium">' +
        '<div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2 text-xl border border-slate-200">' +
          '<i class="fa-solid fa-folder-open"></i>' +
        '</div>' +
        '<div class="font-bold text-slate-700 text-sm">ยังไม่พบไฟล์เอกสารแนบใน Google Drive</div>' +
        '<div class="text-xs text-slate-400 mt-1">ยังไม่มีการอัปโหลดไฟล์สำหรับรหัสพนักงานนี้ หรือไฟล์ยังไม่ได้ถูกบันทึก</div>' +
      '</div>';
      return;
    }

    container.innerHTML = docItems.map(d => {
      const safeUrl = escapeHtml(d.url);
      return '<div class="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 flex items-center justify-between transition-all">' +
        '<div class="flex items-center space-x-3 min-w-0 pr-2">' +
          '<div class="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-sm shadow-xs border shrink-0">' +
            '<i class="fa-solid ' + d.icon + '"></i>' +
          '</div>' +
          '<div class="truncate text-xs font-bold text-slate-800">' + escapeHtml(d.label) + '</div>' +
        '</div>' +
        '<div class="shrink-0">' +
          '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs flex items-center space-x-1.5 transition-all">' +
            '<i class="fa-solid fa-arrow-up-right-from-square"></i>' +
            '<span>' + escapeHtml(dict.doc_btn_view) + '</span>' +
          '</a>' +
        '</div>' +
      '</div>';
    }).join('');
  },

  closeDocModal: function() {
    const modal = document.getElementById('stb-doc-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.style.pointerEvents = 'none';
    }
  },

  openDocViewerFromEditModal: function() {
    if (this.currentEditingStaffId) {
      this.openDocViewerModal(this.currentEditingStaffId);
    }
  },

  updateStaffPagination: function(res) {
    const info = document.getElementById('stb-staff-pagination-info');
    const curPage = document.getElementById('stb-staff-current-page');
    const btnPrev = document.getElementById('stb-btn-prev-page');
    const btnNext = document.getElementById('stb-btn-next-page');

    if (info) info.textContent = 'แสดงหน้า ' + res.currentPage + ' จากทั้งหมด ' + res.totalPages + ' หน้า (' + res.totalCount + ' รายการ)';
    if (curPage) curPage.textContent = res.currentPage + ' / ' + res.totalPages;
    if (btnPrev) btnPrev.disabled = (res.currentPage <= 1);
    if (btnNext) btnNext.disabled = (res.currentPage >= res.totalPages);
  },

  changeStaffPage: function(delta) {
    this.loadStaff(this.currentPage + delta);
  },

  openStaffModal: function(inlineMode = false) {
    const modal = document.getElementById('stb-staff-modal');
    if (!modal) return;
    const card = modal.firstElementChild;
    if (inlineMode) {
      modal.classList.add('active');
      modal.style.position = 'static';
      modal.style.background = 'transparent';
      modal.style.padding = '0';
      modal.style.display = 'block';
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';
      modal.style.pointerEvents = 'auto';
      if (card) {
        card.style.maxWidth = '100%';
        card.style.maxHeight = 'none';
        card.style.margin = '0 auto';
      }
    } else {
      modal.classList.add('active');
      modal.style.position = '';
      modal.style.background = '';
      modal.style.padding = '';
      modal.style.display = 'flex';
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';
      modal.style.pointerEvents = 'auto';
      if (card) {
        card.style.maxWidth = '';
        card.style.maxHeight = '';
        card.style.margin = '';
      }
    }
    setTimeout(() => this.initThaiDatePickers(), 50);
  },

  closeStaffModal: function() {
    if (this.isMyProfileMode) return;
    const modal = document.getElementById('stb-staff-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
    }
    this.currentEditingStaffId = null;
  },

  setStaffSystemKeysLocked: function(locked) {
    const posEl = document.getElementById('stb-form-position');
    const deptEl = document.getElementById('stb-form-dept');
    const statusEl = document.getElementById('stb-form-status');
    const banner = document.getElementById('stb-my-profile-lock-banner');
    const cancelBtn = document.getElementById('stb-btn-cancel-staff-modal');
    const printBtn = document.getElementById('stb-btn-print-from-edit');
    const docBtn = document.getElementById('stb-btn-view-doc-from-edit');

    [posEl, deptEl].forEach(el => {
      if (!el) return;
      el.readOnly = locked;
      el.classList.toggle('bg-slate-100', locked);
      el.classList.toggle('text-slate-600', locked);
      el.classList.toggle('cursor-not-allowed', locked);
      el.classList.toggle('bg-white', !locked);
    });
    if (statusEl) {
      statusEl.disabled = locked;
      statusEl.classList.toggle('bg-slate-100', locked);
      statusEl.classList.toggle('cursor-not-allowed', locked);
    }
    if (banner) banner.style.display = locked ? 'flex' : 'none';
    if (cancelBtn) cancelBtn.style.display = locked ? 'none' : '';
    if (printBtn) printBtn.style.display = locked ? 'none' : '';
    if (docBtn) docBtn.style.display = locked ? 'none' : '';
  },

  populateStaffForm: function(staff) {
    if (!staff) return;
    this.currentEditingStaffId = staff.staffId || '';
    document.getElementById('stb-form-staff-id').value = staff.staffId || '';
    document.getElementById('stb-form-position').value = staff.position || '';
    document.getElementById('stb-form-dept').value = staff.department || '';
    const formSubjSelect = document.getElementById('stb-form-subject-group');
    if (formSubjSelect) {
      const targetSubj = staff.subjectGroup || (staff.position && (staff.position.includes('กลุ่มสาระ') || staff.position.includes('ปฐมวัย')) ? staff.position : '');
      formSubjSelect.value = targetSubj;
      if (targetSubj && !formSubjSelect.value) {
        formSubjSelect.innerHTML += '<option value="' + escapeHtml(targetSubj) + '" selected>' + escapeHtml(targetSubj) + '</option>';
        formSubjSelect.value = targetSubj;
      }
    }
    document.getElementById('stb-form-prefix').value = staff.prefix || '';
    document.getElementById('stb-form-firstname').value = staff.firstName || '';
    document.getElementById('stb-form-lastname').value = staff.lastName || '';
    document.getElementById('stb-form-fn-en').value = staff.firstNameEn || '';
    document.getElementById('stb-form-ln-en').value = staff.lastNameEn || '';
    document.getElementById('stb-form-citizen-id').value = staff.citizenId || '';
    document.getElementById('stb-form-passport-no').value = staff.passportNo || '';
    document.getElementById('stb-form-passport-country').value = staff.passportCountry || '';
    document.getElementById('stb-form-blood-group').value = staff.bloodGroup || '';
    document.getElementById('stb-form-nationality').value = staff.nationality || '';
    document.getElementById('stb-form-race').value = staff.race || '';
    document.getElementById('stb-form-religion').value = staff.religion || '';
    document.getElementById('stb-form-marital-status').value = staff.maritalStatus || '';
    const dynamicAgeModal = this.calculateAgeFromBirthDate(staff.birthDate);
    document.getElementById('stb-form-age').value = (dynamicAgeModal && dynamicAgeModal !== '-') ? dynamicAgeModal : (staff.age || '');
    document.getElementById('stb-form-phone').value = staff.phone || '';
    document.getElementById('stb-form-email').value = staff.email || '';
    const d = staff.addressDetails || {};
    document.getElementById('stb-form-addr-house-no').value = d.houseNo || '';
    document.getElementById('stb-form-addr-moo').value = d.moo || '';
    document.getElementById('stb-form-addr-village').value = d.village || '';
    document.getElementById('stb-form-addr-soi').value = d.soi || '';
    document.getElementById('stb-form-addr-building').value = d.building || '';
    document.getElementById('stb-form-addr-road').value = d.road || '';
    if (window.SitabutrThaiAddress) {
      window.SitabutrThaiAddress.setValues('hr-edit', {
        province: d.province || '',
        district: d.district || '',
        subdistrict: d.subdistrict || '',
        zip: d.postcode || ''
      });
    } else {
      document.getElementById('stb-form-addr-subdistrict').value = d.subdistrict || '';
      document.getElementById('stb-form-addr-district').value = d.district || '';
      document.getElementById('stb-form-addr-province').value = d.province || '';
      document.getElementById('stb-form-addr-postcode').value = d.postcode || '';
    }
    document.getElementById('stb-form-education').value = staff.education || '';
    document.getElementById('stb-form-license-no').value = staff.licenseNo || '';
    document.getElementById('stb-form-sso-no').value = staff.ssoNo || '';
    document.getElementById('stb-form-bank').value = staff.bankAccount || '';
    document.getElementById('stb-form-status').value = staff.status || 'ปฏิบัติงาน';
    document.getElementById('stb-form-notes').value = staff.notes || '';

    const setDateFieldValue = (id, val) => {
      const input = document.getElementById(id);
      if (!input) return;
      const formatted = this.formatDateForInput(val);
      input.value = formatted;
      if (input._flatpickr) {
        input._flatpickr.setDate(formatted, false);
      }
    };

    setDateFieldValue('stb-form-birthdate', staff.birthDate);
    setDateFieldValue('stb-form-license-issue-date', staff.licenseIssueDate);

    let resolvedExpireDate = staff.licenseExpireDate;
    if (staff.licenseIssueDate && (!resolvedExpireDate || String(resolvedExpireDate).trim() === String(staff.licenseIssueDate).trim())) {
      resolvedExpireDate = this.calculateExpireDateFromIssueDate(staff.licenseIssueDate);
    }
    setDateFieldValue('stb-form-license-expire-date', resolvedExpireDate);
    setDateFieldValue('stb-form-start-date', staff.startDate);

    this.onModalLicenseExpireDateChange(document.getElementById('stb-form-license-expire-date')?.value, staff.licenseIssueDate);
  },

  loadMyProfileView: function() {
    this.isMyProfileMode = true;
    ['stb-view-dashboard', 'stb-view-apply', 'stb-view-staff', 'stb-view-home', 'stb-view-staff-login', 'stb-view-staff-dashboard'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    const navHome = document.getElementById('stb-nav-home');
    const quickStaff = document.getElementById('stb-quick-staff');
    if (navHome) navHome.style.display = 'none';
    if (quickStaff) quickStaff.style.display = 'none';

    const titleEl = document.getElementById('stb-staff-modal-title');
    const subEl = document.getElementById('stb-txt-modal-sub');
    const renameBtn = document.getElementById('stb-btn-rename-staff-id');
    if (renameBtn) renameBtn.style.display = 'none';
    if (titleEl) titleEl.textContent = 'ประวัติส่วนตัวของฉัน';
    if (subEl) subEl.textContent = 'กำลังโหลดข้อมูลประวัติส่วนตัวของคุณ...';

    this.setStaffSystemKeysLocked(true);
    this.openStaffModal(true);

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success && res.profile) {
            this.populateStaffForm(res.profile);
            if (titleEl) titleEl.textContent = 'ประวัติส่วนตัวของฉัน (' + (res.profile.staffId || '') + ')';
            if (subEl) subEl.textContent = 'แก้ไขประวัติส่วนตัวได้เฉพาะของตนเอง (ข้อมูลคีย์ระบบถูกล็อกโดยอัตโนมัติ)';
          } else {
            this.showToast(res ? res.message : 'ไม่พบข้อมูลประวัติส่วนตัว', false);
          }
        })
        .withFailureHandler((err) => {
          this.showToast('โหลดข้อมูลไม่สำเร็จ: ' + (err.message || err), false);
        })
        .getMyProfile();
    }
  },

  renameCurrentStaffId: async function() {
    if (this.isMyProfileMode) return;
    const oldId = (document.getElementById('stb-form-staff-id')?.value || this.currentEditingStaffId || '').trim();
    if (!oldId || /^APP-/i.test(oldId)) return;
    let newId = '';
    if (typeof Swal !== 'undefined') {
      const r = await Swal.fire({
        title: 'เปลี่ยนรหัสประจำตัวบุคลากร',
        text: 'รหัสเดิม: ' + oldId + ' (ระบบจะอัปเดตข้อมูลที่เชื่อมโยงทั้งหมดอัตโนมัติ)',
        input: 'text',
        inputPlaceholder: 'ระบุรหัสใหม่ เช่น SB099',
        showCancelButton: true,
        confirmButtonText: 'ยืนยันเปลี่ยนรหัส',
        cancelButtonText: 'ยกเลิก',
        inputValidator: (v) => {
          const val = String(v || '').trim().toUpperCase();
          if (!/^[A-Z0-9_-]{3,20}$/.test(val)) return 'กรุณาระบุรหัส A-Z, 0-9, -, _ ความยาว 3-20 ตัว';
          if (val === oldId.toUpperCase()) return 'รหัสใหม่ต้องไม่ซ้ำกับรหัสเดิม';
          return null;
        }
      });
      if (!r.isConfirmed || !r.value) return;
      newId = String(r.value).trim().toUpperCase();
    } else {
      const p = window.prompt('ระบุรหัสใหม่สำหรับ ' + oldId + ' (เช่น SB099):', oldId);
      if (!p) return;
      newId = p.trim().toUpperCase();
    }
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success) {
            this.currentEditingStaffId = res.newStaffId;
            const idInput = document.getElementById('stb-form-staff-id');
            if (idInput) idInput.value = res.newStaffId;
            const titleEl = document.getElementById('stb-staff-modal-title');
            if (titleEl) titleEl.textContent = 'ย้อนดูและแก้ไขข้อมูลบุคลากรครู (รหัสพนักงาน: ' + res.newStaffId + ')';
            this.showToast(res.message || 'เปลี่ยนรหัสสำเร็จ', true, 'เปลี่ยนรหัสสำเร็จ');
            this.loadStaff(this.currentPage);
          } else {
            this.showToast(res ? res.message : 'เปลี่ยนรหัสไม่สำเร็จ', false, 'แจ้งเตือน');
          }
        })
        .withFailureHandler((err) => {
          this.showToast('เกิดข้อผิดพลาด: ' + (err.message || err), false, 'ล้มเหลว');
        })
        .renameStaffId(oldId, newId);
    }
  },

  openEditAndReviewModal: function(staffId) {
    this.isMyProfileMode = false;
    let staff = (this.currentStaffList || []).find(s => s.staffId === staffId);
    if (!staff && this.allLicenseStaffList) {
      staff = this.allLicenseStaffList.find(s => s.staffId === staffId);
    }
    if (!staff) return;

    const isApplicant = staff.status && (staff.status.includes('ผู้สมัคร') || staff.status.includes('รอการ'));

    const titleEl = document.getElementById('stb-staff-modal-title');
    if (titleEl) {
      titleEl.textContent = isApplicant ? 'ย้อนดูและแก้ไขข้อมูลใบสมัครงาน (รหัสพนักงาน: ' + staffId + ')' : 'ย้อนดูและแก้ไขข้อมูลบุคลากรครู (รหัสพนักงาน: ' + staffId + ')';
    }
    const subEl = document.getElementById('stb-txt-modal-sub');
    if (subEl) subEl.textContent = 'สามารถตรวจสอบและปรับปรุงข้อมูลย้อนหลังได้ทุกช่อง';

    this.setStaffSystemKeysLocked(false);
    const renameBtn = document.getElementById('stb-btn-rename-staff-id');
    if (renameBtn) {
      const canRename = !isApplicant && !/^APP-/i.test(staffId) && String(staffId).toUpperCase() !== 'SB020';
      renameBtn.style.display = canRename ? 'inline-flex' : 'none';
    }

    this.populateStaffForm(staff);
    this.openStaffModal(false);
  },

  calculateExpireDateFromIssueDate: function(issueDateVal) {
    if (!issueDateVal) return '';
    const s = String(issueDateVal).trim();
    if (s.includes('/')) {
      const parts = s.split('/');
      if (parts.length === 3) {
        const d = String(parseInt(parts[0], 10)).padStart(2, '0');
        const m = String(parseInt(parts[1], 10)).padStart(2, '0');
        let y = parseInt(parts[2], 10);
        const beYear = (y < 2400) ? (y + 543 + 5) : (y + 5);
        return `${d}/${m}/${beYear}`;
      }
    } else if (s.includes('-')) {
      const parts = s.split('T')[0].split('-');
      if (parts.length === 3) {
        const d = String(parseInt(parts[2], 10)).padStart(2, '0');
        const m = String(parseInt(parts[1], 10)).padStart(2, '0');
        let y = parseInt(parts[0], 10);
        const beYear = (y < 2400) ? (y + 543 + 5) : (y + 5);
        return `${d}/${m}/${beYear}`;
      }
    }
    return '';
  },

  formatDateForInput: function(dStr) {
    if (!dStr) return '';
    const str = String(dStr).trim();
    if (str.includes('/')) {
      const parts = str.split('/');
      if (parts.length === 3) {
        let yr = parseInt(parts[2], 10);
        if (yr < 2400) yr += 543;
        return parts[0].padStart(2, '0') + '/' + parts[1].padStart(2, '0') + '/' + yr;
      }
    } else if (str.includes('-')) {
      const parts = str.split('T')[0].split('-');
      if (parts.length === 3) {
        let yr = parseInt(parts[0], 10);
        if (yr < 2400) yr += 543;
        return parts[2].padStart(2, '0') + '/' + parts[1].padStart(2, '0') + '/' + yr;
      }
    }
    return str;
  },

  //  ฟังก์ชันคำนวณสถานะและจำนวนวันคงเหลือของใบประกอบวิชาชีพ โดยคำนวณจากวันออกบัตร และวันหมดอายุ
  getLicenseStatus: function(expireDateStr, issueDateStr = null) {
    if (!expireDateStr && !issueDateStr) {
      return { status: 'none', text: 'ไม่มีข้อมูลวันหมดอายุ', days: null, badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' };
    }

    const parseDateHelper = (dateVal) => {
      if (!dateVal) return null;
      const s = String(dateVal).trim();
      let y = 0, m = 0, d = 0;
      if (s.includes('-')) {
        const parts = s.split('T')[0].split('-');
        y = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        d = parseInt(parts[2], 10);
        if (y > 2400) y -= 543;
      } else if (s.includes('/')) {
        const parts = s.split('/');
        d = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        y = parseInt(parts[2], 10);
        if (y > 2400) y -= 543;
      } else {
        return null;
      }
      if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
      return new Date(y, m, d);
    };

    let expDate = parseDateHelper(expireDateStr);
    const issDate = parseDateHelper(issueDateStr);

    //  หากไม่ได้ระบุวันหมดอายุ แต่มีวันออกบัตร: คำนวณวันหมดอายุมาตรฐานคุรุสภา +5 ปี จากวันออกบัตร
    if (!expDate && issDate) {
      expDate = new Date(issDate.getFullYear() + 5, issDate.getMonth(), issDate.getDate());
    }

    if (!expDate) {
      return { 
        status: 'none', 
        dotHtml: '<span class="inline-block w-2 h-2 rounded-full bg-slate-400 mr-1.5 shrink-0"></span>',
        text: 'ไม่มีข้อมูลวันหมดอายุ', 
        days: null, 
        badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' 
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expDate.setHours(0, 0, 0, 0);

    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const thresholdDays = (this.licenseAlertMonths === 6) ? 180 : 90;

    // ฟังก์ชันคำนวณความแตกต่างแบบปฏิทินจริง (ปี/เดือน/วัน)
    const calcDateDiff = (d1, d2) => {
      const isPast = d2 < d1;
      const from = isPast ? d2 : d1;
      const to = isPast ? d1 : d2;

      let y = to.getFullYear() - from.getFullYear();
      let m = to.getMonth() - from.getMonth();
      let d = to.getDate() - from.getDate();

      if (d < 0) {
        m--;
        const prevMonthDays = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
        d += prevMonthDays;
      }
      if (m < 0) {
        y--;
        m += 12;
      }

      const totalMonths = (y * 12) + m;
      const totalDays = Math.round(Math.abs(d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));

      let diffStr = '';
      if (y > 0) diffStr += y + ' ปี ';
      if (m > 0) diffStr += m + ' เดือน ';
      if (d > 0 || (!y && !m)) diffStr += d + ' วัน';

      return { y, m, d, totalMonths, totalDays, diffStr: diffStr.trim(), isPast };
    };

    // คำนวณอายุการใช้งานของบัตร (จากวันออกบัตร จนถึง วันหมดอายุ)
    let totalValidityText = '';
    let totalDays = 0;
    if (issDate) {
      issDate.setHours(0, 0, 0, 0);
      const cardDiff = calcDateDiff(issDate, expDate);
      totalDays = cardDiff.totalDays;
      if (totalDays > 0) {
        totalValidityText = cardDiff.diffStr + (cardDiff.totalMonths > 0 && cardDiff.y > 0 ? ' (' + cardDiff.totalMonths + ' เดือน)' : '');
      } else {
        totalValidityText = '0 วัน';
      }
    }

    const remDiff = calcDateDiff(today, expDate);

    if (diffDays < 0) {
      return {
        status: 'expired',
        days: diffDays,
        totalDays: totalDays,
        totalValidityText: totalValidityText,
        dotHtml: '<span class="inline-block w-2 h-2 rounded-full bg-rose-500 mr-1.5 shrink-0"></span>',
        text: 'หมดอายุแล้ว ' + remDiff.totalDays + ' วัน' + (remDiff.diffStr ? ' (' + remDiff.diffStr + ')' : ''),
        detailText: 'หมดอายุแล้ว ' + remDiff.totalDays + ' วัน' + (remDiff.diffStr ? ' (' + remDiff.diffStr + ')' : '') + (totalValidityText ? ' [อายุบัตร ' + totalValidityText + ']' : ''),
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
        rowClass: 'bg-rose-50/75 border-l-4 border-rose-500'
      };
    } else if (diffDays === 0) {
      return {
        status: 'warning',
        days: 0,
        totalDays: totalDays,
        totalValidityText: totalValidityText,
        dotHtml: '<span class="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1.5 shrink-0"></span>',
        text: 'หมดอายุวันนี้!',
        detailText: 'หมดอายุวันนี้!' + (totalValidityText ? ' [อายุบัตร ' + totalValidityText + ']' : ''),
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
        rowClass: 'bg-amber-50/75 border-l-4 border-amber-500'
      };
    } else if (diffDays <= thresholdDays) {
      return {
        status: 'warning',
        days: diffDays,
        totalDays: totalDays,
        totalValidityText: totalValidityText,
        dotHtml: '<span class="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1.5 shrink-0"></span>',
        text: 'เหลืออีก ' + remDiff.diffStr + ' (เหลือ ' + remDiff.totalDays + ' วัน)',
        detailText: 'เหลืออีก ' + remDiff.diffStr + ' (เหลือ ' + remDiff.totalDays + ' วัน)' + (totalValidityText ? ' [อายุบัตร ' + totalValidityText + ']' : ''),
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
        rowClass: 'bg-amber-50/75 border-l-4 border-amber-500'
      };
    } else {
      return {
        status: 'good',
        days: diffDays,
        totalDays: totalDays,
        totalValidityText: totalValidityText,
        dotHtml: '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5 shrink-0"></span>',
        text: 'ปกติ (เหลืออีก ' + remDiff.diffStr + ')',
        detailText: 'ปกติ (เหลืออีก ' + remDiff.diffStr + ' / ' + remDiff.totalDays + ' วัน)' + (totalValidityText ? ' [อายุบัตร ' + totalValidityText + ']' : ''),
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        rowClass: ''
      };
    }
  },

  //  ตั้งค่าเกณฑ์แจ้งเตือนล่วงหน้า 3 เดือน หรือ 6 เดือน
  setLicenseAlertMonths: function(months) {
    this.licenseAlertMonths = parseInt(months, 10) === 6 ? 6 : 3;
    SafeStorage.setItem('STB_LICENSE_ALERT_MONTHS', this.licenseAlertMonths.toString());
    this.updateLicenseThresholdButtons();
    if (this.currentStaffList && this.currentStaffList.length > 0) {
      this.renderStaffTable(this.currentStaffList);
    }
    const modal = document.getElementById('stb-license-alert-modal');
    if (modal && modal.style.display !== 'none') {
      this.renderLicenseAlertModal(this.licenseActiveFilterType || 'all');
    }
  },

  updateLicenseThresholdButtons: function() {
    const is6 = (this.licenseAlertMonths === 6);
    const btn3 = document.getElementById('stb-btn-threshold-3');
    const btn6 = document.getElementById('stb-btn-threshold-6');
    if (btn3 && btn6) {
      btn3.className = !is6 ? 'px-2.5 py-1 rounded-md font-bold text-[11px] transition-all bg-amber-500 text-white shadow-xs' : 'px-2.5 py-1 rounded-md font-bold text-[11px] transition-all text-slate-600 hover:text-amber-700';
      btn6.className = is6 ? 'px-2.5 py-1 rounded-md font-bold text-[11px] transition-all bg-amber-500 text-white shadow-xs' : 'px-2.5 py-1 rounded-md font-bold text-[11px] transition-all text-slate-600 hover:text-amber-700';
    }

    const modalBtn3 = document.getElementById('stb-modal-btn-m3');
    const modalBtn6 = document.getElementById('stb-modal-btn-m6');
    if (modalBtn3 && modalBtn6) {
      modalBtn3.className = !is6 ? 'px-3 py-1 rounded-lg font-bold text-xs bg-amber-500 text-white shadow-xs' : 'px-3 py-1 rounded-lg font-bold text-xs text-slate-600 hover:text-amber-700';
      modalBtn6.className = is6 ? 'px-3 py-1 rounded-lg font-bold text-xs bg-amber-500 text-white shadow-xs' : 'px-3 py-1 rounded-lg font-bold text-xs text-slate-600 hover:text-amber-700';
    }

    const modalBadge = document.getElementById('stb-modal-threshold-badge');
    if (modalBadge) {
      modalBadge.textContent = 'เกณฑ์: ล่วงหน้า ' + (is6 ? '6 เดือน (180 วัน)' : '3 เดือน (90 วัน)');
    }
  },

  //  Toggle กรองเฉพาะผู้ที่ใบอนุญาตใกล้หมดอายุในหน้าตาราง
  toggleExpiringFilter: function() {
    this.licenseFilterOnly = !this.licenseFilterOnly;
    const btn = document.getElementById('stb-btn-filter-expiring');
    const txt = document.getElementById('stb-txt-filter-expiring');
    if (btn && txt) {
      if (this.licenseFilterOnly) {
        btn.className = 'px-3 py-1.5 bg-amber-500 text-white border border-amber-600 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 shadow-xs';
        txt.textContent = 'แสดงทั้งหมด';
      } else {
        btn.className = 'px-3 py-1.5 bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition-all flex items-center space-x-1';
        txt.textContent = 'กรองเฉพาะใกล้หมดอายุ';
      }
    }
    this.renderStaffTable(this.currentStaffList);
  },

  //  อัปเดตตัวเลขนับและสถานะการแจ้งเตือน
  updateLicenseStats: function(staffList) {
    let expiredCount = 0;
    let warningCount = 0;
    let goodCount = 0;

    const sourceList = (this.allLicenseStaffList && this.allLicenseStaffList.length > 0) ? this.allLicenseStaffList : (staffList || []);

    sourceList.forEach(s => {
      const info = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      if (info.status === 'expired') expiredCount++;
      else if (info.status === 'warning') warningCount++;
      else if (info.status === 'good') goodCount++;
    });

    const elExp = document.getElementById('stb-count-license-expired');
    const elWarn = document.getElementById('stb-count-license-warning');
    if (elExp) elExp.textContent = expiredCount;
    if (elWarn) elWarn.textContent = warningCount;

    const modalExp = document.getElementById('stb-modal-kpi-expired');
    const modalWarn = document.getElementById('stb-modal-kpi-warning');
    const modalGood = document.getElementById('stb-modal-kpi-good');
    if (modalExp) modalExp.textContent = expiredCount;
    if (modalWarn) modalWarn.textContent = warningCount;
    if (modalGood) modalGood.textContent = goodCount;
  },

  //  เปิด Popup สรุปรายชื่อที่ใบประกอบวิชาชีพใกล้หมดอายุ
  // onlyIfNeedsRenewal = true: เมื่อเข้าสู่ระบบ หากไม่มีรายชื่อไหนใบประกอบวิชาชีพใกล้หมด ไม่ต้องแจ้งเตือน
  openLicenseAlertModal: function(onlyIfNeedsRenewal = false) {
    const modal = document.getElementById('stb-license-alert-modal');
    if (!modal) return;

    //  ตรวจสอบ: ถ้าเข้าสู่ระบบแล้วไม่มีรายชื่อใดที่ใกล้หมดอายุหรือหมดอายุเลย ไม่ต้องเด้ง Popup แจ้งเตือน
    if (onlyIfNeedsRenewal) {
      const sourceList = (this.allLicenseStaffList && this.allLicenseStaffList.length > 0) ? this.allLicenseStaffList : (this.currentStaffList || []);
      const hasExpiring = sourceList.some(s => {
        const info = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
        return info.status === 'expired' || info.status === 'warning';
      });
      if (!hasExpiring) {
        return; // ไม่ต้องแจ้งเตือน
      }
    }

    this.updateLicenseThresholdButtons();
    this.renderLicenseAlertModal(this.licenseActiveFilterType || 'all');
    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
  },

  closeLicenseAlertModal: function() {
    const modal = document.getElementById('stb-license-alert-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.style.pointerEvents = 'none';
    }
  },

  //  เรนเดอร์ตารางสรุปรายชื่อใน Modal Popup
  renderLicenseAlertModal: function(filterType = 'all') {
    this.licenseActiveFilterType = filterType;
    const tbody = document.getElementById('stb-license-alert-tbody');
    if (!tbody) return;

    // อัปเดตสไตล์ปุ่ม Sub-tab
    const tabAll = document.getElementById('stb-modal-filter-all');
    const tabExp = document.getElementById('stb-modal-filter-expired');
    const tabWarn = document.getElementById('stb-modal-filter-warning');
    const tabNone = document.getElementById('stb-modal-filter-none');
    if (tabAll) tabAll.className = (filterType === 'all') ? 'px-2.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-2xs' : 'px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-50';
    if (tabExp) tabExp.className = (filterType === 'expired') ? 'px-2.5 py-1.5 rounded-lg bg-rose-600 text-white shadow-2xs' : 'px-2.5 py-1.5 rounded-lg bg-white text-rose-700 border border-rose-200 hover:bg-rose-50';
    if (tabWarn) tabWarn.className = (filterType === 'warning') ? 'px-2.5 py-1.5 rounded-lg bg-amber-500 text-white shadow-2xs' : 'px-2.5 py-1.5 rounded-lg bg-white text-amber-800 border border-amber-200 hover:bg-amber-50';
    if (tabNone) tabNone.className = (filterType === 'none') ? 'px-2.5 py-1.5 rounded-lg bg-slate-700 text-white shadow-2xs' : 'px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-50';

    const sourceList = (this.allLicenseStaffList && this.allLicenseStaffList.length > 0) ? this.allLicenseStaffList : (this.currentStaffList || []);

    if (!sourceList || sourceList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-slate-400 font-medium"><i class="fa-solid fa-spinner animate-spin text-amber-600 mr-2"></i>กำลังตรวจสอบข้อมูลใบประกอบวิชาชีพ...</td></tr>';
      return;
    }

    let list = sourceList.map(s => {
      const info = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      return Object.assign({}, s, { licenseStatusInfo: info });
    });

    const expiredList = list.filter(item => item.licenseStatusInfo.status === 'expired');
    const warningList = list.filter(item => item.licenseStatusInfo.status === 'warning');
    const noneList = list.filter(item => item.licenseStatusInfo.status === 'none');
    const needsRenewalList = list.filter(item => item.licenseStatusInfo.status === 'expired' || item.licenseStatusInfo.status === 'warning');

    const countAllEl = document.getElementById('stb-modal-count-all');
    const countExpEl = document.getElementById('stb-modal-count-expired');
    const countWarnEl = document.getElementById('stb-modal-count-warning');
    const countNoneEl = document.getElementById('stb-modal-count-none');
    if (countAllEl) countAllEl.textContent = needsRenewalList.length;
    if (countExpEl) countExpEl.textContent = expiredList.length;
    if (countWarnEl) countWarnEl.textContent = warningList.length;
    if (countNoneEl) countNoneEl.textContent = noneList.length;

    let targetItems = [];
    if (filterType === 'expired') targetItems = expiredList;
    else if (filterType === 'warning') targetItems = warningList;
    else if (filterType === 'none') targetItems = noneList;
    else targetItems = needsRenewalList;

    if (targetItems.length === 0) {
      if (filterType === 'all' || filterType === 'expired' || filterType === 'warning') {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-slate-500 font-medium">' +
          '<div class="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2 text-xl border border-emerald-200"><i class="fa-solid fa-circle-check"></i></div>' +
          '<div class="font-bold text-slate-800 text-sm">ยอดเยี่ยม! ไม่มีใบประกอบวิชาชีพที่หมดอายุหรือใกล้หมดอายุในขณะนี้</div>' +
          '<div class="text-xs text-slate-400 mt-1">บุคลากรทุกคนมีสถานะใบอนุญาตเป็นปัจจุบัน</div>' +
          (noneList.length > 0 ? '<div class="mt-3"><button type="button" onclick="STB_APP.renderLicenseAlertModal(\'none\')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-300">ตรวจดูรายชื่อที่ยังไม่ได้ระบุวันหมดอายุ (' + noneList.length + ' คน)</button></div>' : '') +
          '</td></tr>';
      } else {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-slate-400 font-medium">ไม่มีบุคลากรที่อยู่ในเกณฑ์ที่เลือกในขณะนี้</td></tr>';
      }
      return;
    }

    tbody.innerHTML = targetItems.map(s => {
      const st = s.licenseStatusInfo;
      const safeId = escapeHtml(s.staffId);
      const safeName = escapeHtml(s.fullName);
      const safePos = escapeHtml(s.position || '-');
      const safeDept = escapeHtml(getDeptDisplayName(s.department, this.currentLang) || '-');
      const safeLicNo = escapeHtml(s.licenseNo || '-');
      const safeExpDate = escapeHtml(s.licenseExpireDate || '-');

      return '<tr class="hover:bg-amber-50/40 transition-colors">' +
        '<td class="py-2.5 px-3 font-mono font-bold text-sky-800"><span class="px-2 py-0.5 rounded bg-sky-50 border border-sky-200">' + safeId + '</span></td>' +
        '<td class="py-2.5 px-3 font-bold text-slate-900">' + safeName + '</td>' +
        '<td class="py-2.5 px-3 text-slate-600">' + safePos + ' <span class="text-[10px] text-slate-400 block">(' + safeDept + ')</span></td>' +
        '<td class="py-2.5 px-3 font-mono text-slate-700">' + safeLicNo + '</td>' +
        '<td class="py-2.5 px-3 font-semibold text-slate-800">' + safeExpDate + (s.licenseIssueDate ? '<div class="text-[10px] text-slate-400 font-normal">ออก: ' + escapeHtml(s.licenseIssueDate) + '</div>' : '') + '</td>' +
        '<td class="py-2.5 px-3"><span class="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold ' + st.badgeClass + ' border">' + (st.dotHtml || '') + escapeHtml(st.text) + '</span>' + (st.totalValidityText ? '<div class="text-[10px] text-slate-500 mt-0.5">อายุบัตร ' + st.totalValidityText + '</div>' : '') + '</td>' +
        '<td class="py-2.5 px-3 text-center space-x-1">' +
          '<button type="button" onclick="STB_APP.openEditFromAlertModal(\'' + safeId + '\')" class="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold text-[11px] border border-blue-200" title="แก้ไข/ต่ออายุ">' +
            '<i class="fa-solid fa-pen-to-square mr-1"></i> แก้ไข' +
          '</button>' +
          '<button type="button" onclick="STB_APP.openReportViewerInNewTab(\'' + safeId + '\')" class="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-bold text-[11px] border border-emerald-200" title="พิมพ์รายงาน A4">' +
            '<i class="fa-solid fa-print"></i>' +
          '</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  },

  openEditFromAlertModal: function(staffId) {
    this.closeLicenseAlertModal();
    this.openEditAndReviewModal(staffId);
  },

  onLicenseIssueDateChange: function(issueDateVal, isModal = false) {
    if (!issueDateVal) return;
    const expireInput = document.getElementById(isModal ? 'stb-form-license-expire-date' : 'stb-app-license-expire-date');
    if (!expireInput) return;

    //  คำนวณวันหมดอายุมาตรฐานคุรุสภา +5 ปี อัตโนมัติทันที
    const s = String(issueDateVal).trim();
    let autoExpireStr = '';
    let ceTargetDate = null;
    if (s.includes('/')) {
      const parts = s.split('/');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        let y = parseInt(parts[2], 10);
        const beYear = (y < 2400) ? (y + 543 + 5) : (y + 5);
        const ceYear = (y > 2400) ? (y - 543 + 5) : (y + 5);
        autoExpireStr = `${String(d).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${beYear}`;
        ceTargetDate = new Date(ceYear, m, d);
      }
    } else if (s.includes('-')) {
      const parts = s.split('T')[0].split('-');
      if (parts.length === 3) {
        const d = parseInt(parts[2], 10);
        const m = parseInt(parts[1], 10) - 1;
        let y = parseInt(parts[0], 10);
        const beYear = (y < 2400) ? (y + 543 + 5) : (y + 5);
        const ceYear = (y > 2400) ? (y - 543 + 5) : (y + 5);
        autoExpireStr = `${String(d).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${beYear}`;
        ceTargetDate = new Date(ceYear, m, d);
      }
    }

    if (autoExpireStr) {
      expireInput.value = autoExpireStr;
      if (expireInput._flatpickr && ceTargetDate) {
        expireInput._flatpickr.setDate(ceTargetDate, false);
      }
    }

    if (isModal) {
      this.onModalLicenseExpireDateChange(expireInput.value || autoExpireStr, issueDateVal);
    } else {
      this.onAppLicenseDateChange();
    }
  },

  onAppLicenseDateChange: function() {
    const preview = document.getElementById('stb-app-license-preview');
    if (!preview) return;
    const issueVal = document.getElementById('stb-app-license-issue-date')?.value || '';
    const expireVal = document.getElementById('stb-app-license-expire-date')?.value || '';
    if (!issueVal && !expireVal) {
      preview.textContent = '';
      return;
    }
    const info = this.getLicenseStatus(expireVal, issueVal);
    let colorClass = 'text-emerald-700 font-bold';
    if (info.status === 'expired') colorClass = 'text-rose-600 font-bold';
    else if (info.status === 'warning') colorClass = 'text-amber-700 font-bold';
    preview.innerHTML = '<i class="fa-solid fa-clock mr-1"></i><span class="' + colorClass + '">' + info.detailText + '</span>';
  },

  onModalLicenseExpireDateChange: function(dateVal, issueVal = null) {
    const preview = document.getElementById('stb-form-license-expire-preview');
    if (!preview) return;
    const issVal = issueVal || document.getElementById('stb-form-license-issue-date')?.value || '';
    if (!dateVal && !issVal) {
      preview.textContent = '-';
      preview.className = 'text-[10px] text-slate-500 mt-0.5 font-medium';
      return;
    }
    const info = this.getLicenseStatus(dateVal, issVal);
    let colorClass = 'text-emerald-600';
    if (info.status === 'expired') colorClass = 'text-rose-600';
    else if (info.status === 'warning') colorClass = 'text-amber-600';
    preview.innerHTML = '<i class="fa-solid fa-clock mr-1"></i>สถานะ: <span class="font-bold ' + colorClass + '">' + info.detailText + '</span>';
  },

  submitStaffForm: function(e) {
    e.preventDefault();
    const btnSave = document.getElementById('stb-btn-save-staff-submit');
    if (btnSave) {
      btnSave.disabled = true;
      btnSave.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> <span>กำลังบันทึก...</span>';
    }

    const resetSaveBtn = () => {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> <span>บันทึกการแก้ไขข้อมูล</span>';
      }
    };

    const houseNo = (document.getElementById('stb-form-addr-house-no')?.value || '').trim();
    const moo = (document.getElementById('stb-form-addr-moo')?.value || '').trim();
    const village = (document.getElementById('stb-form-addr-village')?.value || '').trim();
    const soi = (document.getElementById('stb-form-addr-soi')?.value || '').trim();
    const building = (document.getElementById('stb-form-addr-building')?.value || '').trim();
    const road = (document.getElementById('stb-form-addr-road')?.value || '').trim();
    const subdistrict = (document.getElementById('stb-form-addr-subdistrict')?.value || '').trim();
    const district = (document.getElementById('stb-form-addr-district')?.value || '').trim();
    const province = (document.getElementById('stb-form-addr-province')?.value || '').trim();
    const postcode = (document.getElementById('stb-form-addr-postcode')?.value || '').trim();

    const addrParts = [];
    if (houseNo) addrParts.push(houseNo);
    if (moo && moo !== '-') addrParts.push('หมู่ ' + moo);
    if (village) addrParts.push('หมู่บ้าน' + village);
    if (soi) addrParts.push('ซอย' + soi);
    if (building) addrParts.push(building);
    if (road) addrParts.push('ถ.' + road);
    if (subdistrict) addrParts.push('ต./แขวง' + subdistrict);
    if (district) addrParts.push('อ./เขต' + district);
    if (province) addrParts.push('จ.' + province);
    if (postcode) addrParts.push(postcode);
    const combinedAddress = addrParts.join(' ').trim();

    const staffItem = {
      staffId: (document.getElementById('stb-form-staff-id')?.value || this.currentEditingStaffId || '').trim(),
      position: (document.getElementById('stb-form-position')?.value || '').trim(),
      department: (document.getElementById('stb-form-dept')?.value || '').trim(),
      subjectGroup: (document.getElementById('stb-form-subject-group')?.value || '').trim(),
      prefix: (document.getElementById('stb-form-prefix')?.value || '').trim(),
      firstName: (document.getElementById('stb-form-firstname')?.value || '').trim(),
      lastName: (document.getElementById('stb-form-lastname')?.value || '').trim(),
      firstNameEn: (document.getElementById('stb-form-fn-en')?.value || '').trim(),
      lastNameEn: (document.getElementById('stb-form-ln-en')?.value || '').trim(),
      citizenId: (document.getElementById('stb-form-citizen-id')?.value || '').trim(),
      passportNo: (document.getElementById('stb-form-passport-no')?.value || '').trim(),
      passportCountry: (document.getElementById('stb-form-passport-country')?.value || '').trim(),
      birthDate: (document.getElementById('stb-form-birthdate')?.value || '').trim(),
      bloodGroup: (document.getElementById('stb-form-blood-group')?.value || '').trim(),
      nationality: (document.getElementById('stb-form-nationality')?.value || '').trim(),
      race: (document.getElementById('stb-form-race')?.value || '').trim(),
      religion: (document.getElementById('stb-form-religion')?.value || '').trim(),
      maritalStatus: (document.getElementById('stb-form-marital-status')?.value || '').trim(),
      age: (document.getElementById('stb-form-age')?.value || '').trim(),
      phone: (document.getElementById('stb-form-phone')?.value || '').trim(),
      email: (document.getElementById('stb-form-email')?.value || '').trim(),
      address: combinedAddress,
      addressHouseNo: houseNo,
      addressMoo: moo || '-',
      addressVillage: village,
      addressSoi: soi,
      addressBuilding: building,
      addressRoad: road,
      addressSubdistrict: subdistrict,
      addressDistrict: district,
      addressProvince: province,
      addressPostcode: postcode,
      education: (document.getElementById('stb-form-education')?.value || '').trim(),
      licenseNo: (document.getElementById('stb-form-license-no')?.value || '').trim(),
      licenseIssueDate: (document.getElementById('stb-form-license-issue-date')?.value || '').trim(),
      licenseExpireDate: (document.getElementById('stb-form-license-expire-date')?.value || '').trim(),
      ssoNo: (document.getElementById('stb-form-sso-no')?.value || '').trim(),
      bankAccount: (document.getElementById('stb-form-bank')?.value || '').trim(),
      status: (document.getElementById('stb-form-status')?.value || 'ปฏิบัติงาน'),
      startDate: (document.getElementById('stb-form-start-date')?.value || '').trim(),
      notes: (document.getElementById('stb-form-notes')?.value || '').trim()
    };

    const operator = this.currentUser ? (this.currentUser.username + ' (' + this.currentUser.fullName + ')') : 'ผู้ดูแลระบบ';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      if (this.isMyProfileMode) {
        google.script.run
          .withSuccessHandler((res) => {
            resetSaveBtn();
            if (res && res.success) {
              if (res.profile) this.populateStaffForm(res.profile);
              this.showToast(res.message || 'บันทึกประวัติส่วนตัวเรียบร้อยแล้ว', true, 'บันทึกสำเร็จ');
            } else {
              this.showToast(res ? res.message : 'บันทึกไม่สำเร็จ', false, 'แจ้งเตือน');
            }
          })
          .withFailureHandler((err) => {
            resetSaveBtn();
            this.showToast('เกิดข้อผิดพลาด: ' + (err.message || err.toString()), false, 'ล้มเหลว');
          })
          .saveMyProfile(staffItem);
      } else {
        google.script.run
          .withSuccessHandler((res) => {
            resetSaveBtn();
            if (res && res.success) {
              if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('hr_apply');
              this.showToast(res.message, true, 'แก้ไขสำเร็จ');
              this.broadcastRealtimeEvent('STAFF_UPDATED', { staffId: staffItem.staffId });
              this.closeStaffModal();
              this.loadStaff(this.currentPage);
              this.loadDashboard();
            } else {
              this.showToast(res ? res.message : 'บันทึกไม่สำเร็จ', false, 'แจ้งเตือน');
            }
          })
          .withFailureHandler((err) => {
            resetSaveBtn();
            this.showToast('เกิดข้อผิดพลาด: ' + (err.message || err.toString()), false, 'ล้มเหลว');
          })
          .saveStaffBatch(staffItem, operator);
      }
    } else {
      resetSaveBtn();
      this.showToast('จำลองบันทึกข้อมูลเรียบร้อย (Local Mode)', true);
      this.closeStaffModal();
    }
  },

  openDeleteModal: function(staffId) {
    this.pendingDeleteId = staffId;
    const modal = document.getElementById('stb-delete-modal');
    const targetLabel = document.getElementById('stb-delete-target-id');
    if (targetLabel) targetLabel.textContent = staffId;
    if (modal) {
      modal.classList.add('active');
      modal.style.display = 'flex';
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';
    }
  },

  closeDeleteModal: function() {
    this.pendingDeleteId = null;
    const modal = document.getElementById('stb-delete-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
    }
  },

  //  Double-click protection & Loading State on Delete Confirmation
  confirmDeleteStaff: function() {
    if (!this.pendingDeleteId) return;
    const btnDelete = document.getElementById('stb-btn-confirm-delete');
    if (btnDelete) {
      btnDelete.disabled = true;
      btnDelete.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> <span>กำลังลบข้อมูล...</span>';
    }

    const resetDeleteBtn = () => {
      if (btnDelete) {
        btnDelete.disabled = false;
        btnDelete.innerHTML = '<i class="fa-solid fa-trash-can"></i> <span>ยืนยันการลบ</span>';
      }
    };

    const staffId = this.pendingDeleteId;
    const operator = this.currentUser ? (this.currentUser.username + ' (' + this.currentUser.fullName + ')') : 'ผู้ดูแลระบบ';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          resetDeleteBtn();
          if (res && res.success) {
            if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('hr_apply');
            this.showToast(res.message, true, 'ลบข้อมูลสำเร็จ');
            this.broadcastRealtimeEvent('STAFF_DELETED', { staffId });
            this.closeDeleteModal();
            this.loadStaff(this.currentPage);
            this.loadDashboard();
          } else {
            this.showToast(res ? res.message : 'ลบไม่สำเร็จ', false);
          }
        })
        .withFailureHandler((err) => {
          resetDeleteBtn();
          this.showToast('เกิดข้อผิดพลาด: ' + err.toString(), false);
        })
        .deleteStaffRecord(staffId, operator);
    }
  },

  renderGroupFilterPills: function(groupCounts) {
    const host = document.getElementById('stb-group-pills');
    if (!host || !groupCounts) return;
    const filterSelect = document.getElementById('stb-staff-dept-filter');
    const curVal = filterSelect ? filterSelect.value : '';
    const entries = [{ key: '', label: 'ทั้งหมด', count: groupCounts.__ALL__ || 0 }];
    Object.keys(groupCounts).forEach(function(k) {
      if (k === '__ALL__' || k === '__EMPTY__' || k === '__APPLICANTS__') return;
      entries.push({ key: k, label: k, count: groupCounts[k] || 0 });
    });
    entries.push({ key: '__EMPTY__', label: 'ยังไม่ระบุกลุ่ม', count: groupCounts.__EMPTY__ || 0 });
    entries.push({ key: '__APPLICANTS__', label: 'ผู้สมัครงานรอพิจารณา', count: groupCounts.__APPLICANTS__ || 0 });
    host.innerHTML = entries.map(function(item) {
      const active = curVal === item.key;
      const cls = active
        ? 'px-2.5 py-1 rounded-full bg-blue-600 text-white border border-blue-600 shadow-xs transition-all'
        : 'px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-200 transition-all';
      return '<button type="button" onclick="STB_APP.selectGroupPill(\'' + escapeHtml(item.key) + '\')" class="' + cls + '">' +
        escapeHtml(item.label) + ' <span class="ml-1 opacity-85">(' + item.count + ')</span></button>';
    }).join('');
  },

  selectGroupPill: function(deptKey) {
    const sel = document.getElementById('stb-staff-dept-filter');
    if (sel) sel.value = deptKey;
    this.loadStaff(1);
  },

  openAddStaffModal: function() {
    const form = document.getElementById('stb-add-staff-form');
    if (form) form.reset();
    const modal = document.getElementById('stb-add-staff-modal');
    if (modal) {
      modal.classList.add('active');
      modal.style.display = 'flex';
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';
      modal.style.pointerEvents = 'auto';
    }
  },

  closeAddStaffModal: function() {
    const modal = document.getElementById('stb-add-staff-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.style.pointerEvents = 'none';
    }
  },

  submitAddStaff: function(e) {
    if (e) e.preventDefault();
    const btn = document.getElementById('stb-btn-save-new-staff');
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก...'; }
    const resetBtn = () => { if (btn) { btn.disabled = false; btn.textContent = 'บันทึกบุคลากรใหม่'; } };
    const item = {
      isNew: true,
      staffId: (document.getElementById('stb-new-staffId')?.value || '').trim(),
      department: (document.getElementById('stb-new-department')?.value || 'ครูและบุคลากรทางการศึกษา').trim(),
      prefix: (document.getElementById('stb-new-prefix')?.value || '').trim(),
      position: (document.getElementById('stb-new-position')?.value || 'ครูผู้สอน').trim(),
      firstName: (document.getElementById('stb-new-firstName')?.value || '').trim(),
      lastName: (document.getElementById('stb-new-lastName')?.value || '').trim(),
      phone: (document.getElementById('stb-new-phone')?.value || '').trim(),
      citizenId: (document.getElementById('stb-new-citizenId')?.value || '').trim(),
      email: (document.getElementById('stb-new-email')?.value || '').trim(),
      status: (document.getElementById('stb-new-status')?.value || 'ปฏิบัติงาน').trim()
    };
    item.fullName = (item.prefix + item.firstName + ' ' + item.lastName).trim();
    google.script.run
      .withSuccessHandler((res) => {
        resetBtn();
        if (res && res.success) {
          this.showToast(res.message || 'เพิ่มบุคลากรสำเร็จ', true);
          this.closeAddStaffModal();
          this.loadStaff(1);
          this.loadDashboard();
        } else {
          this.showToast(res ? res.message : 'เพิ่มบุคลากรไม่สำเร็จ', false);
        }
      })
      .withFailureHandler((err) => {
        resetBtn();
        this.showToast('เกิดข้อผิดพลาด: ' + err, false);
      })
      .saveStaffBatch(item);
  },

  approveApplicant: function(appId, defaultDept) {
    if (!appId) return;
    if (!confirm('ยืนยันอนุมัติรับผู้สมัคร (' + appId + ') เข้าเป็นบุคลากรในระบบ?')) return;
    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success) {
          this.showToast(res.message || 'อนุมัติรับเข้าสำเร็จ', true);
          this.loadStaff(1);
          this.loadDashboard();
        } else {
          this.showToast(res ? res.message : 'อนุมัติไม่สำเร็จ', false);
        }
      })
      .withFailureHandler((err) => this.showToast('เกิดข้อผิดพลาด: ' + err, false))
      .approveJobApplication(appId, defaultDept === 'ผู้สมัครงานรอพิจารณา' ? 'ครูและบุคลากรทางการศึกษา' : defaultDept);
  },
  openExportModal: function(defaultAction = 'all') {
    const modal = document.getElementById('stb-export-modal');
    if (!modal) return;

    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';

    // ไฮไลต์ปุ่มตาม action ที่กดเข้ามา
    const btnExcel = document.getElementById('stb-btn-modal-export-excel');
    const btnPdf = document.getElementById('stb-btn-modal-export-pdf');
    if (btnExcel && btnPdf) {
      if (defaultAction === 'excel') {
        btnExcel.classList.add('ring-4', 'ring-emerald-300');
        btnPdf.classList.remove('ring-4', 'ring-indigo-300');
      } else if (defaultAction === 'pdf') {
        btnPdf.classList.add('ring-4', 'ring-indigo-300');
        btnExcel.classList.remove('ring-4', 'ring-emerald-300');
      } else {
        btnExcel.classList.remove('ring-4', 'ring-emerald-300');
        btnPdf.classList.remove('ring-4', 'ring-indigo-300');
      }
    }

    // หากยังไม่มีข้อมูลทั้งโรงเรียน หรือมีข้อมูลที่ค้างจากขีดจำกัดเดิม ให้ดึงข้อมูลสดมาเตรียมไว้
    if (!this.allSchoolStaffList || this.allSchoolStaffList.length <= 100) {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        const countBadge = document.getElementById('stb-export-selected-count');
        if (countBadge) countBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        google.script.run
          .withSuccessHandler((res) => {
            if (res && res.success && res.data) {
              this.allSchoolStaffList = res.data;
              this.renderExportDepartmentCheckboxes();
              this.updateExportSelectionCount();
            }
          })
          .getAllStaffExportData();
      }
    }

    this.renderExportDepartmentCheckboxes();
    this.updateExportSelectionCount();
  },

  // ปิดหน้าต่างเลือกกลุ่มส่งออก
  closeExportModal: function() {
    const modal = document.getElementById('stb-export-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.style.pointerEvents = 'none';
    }
  },

  // สร้าง Checkbox กลุ่มงาน/ฝ่ายทั้งหมด
  renderExportDepartmentCheckboxes: function() {
    const container = document.getElementById('stb-export-dept-list');
    if (!container) return;

    const source = this.allSchoolStaffList || this.currentStaffList || [];
    const deptSet = new Set();

    // รวบรวมจากข้อมูลบุคลากรจริง
    source.forEach(s => {
      if (s.department && s.department.trim()) deptSet.add(s.department.trim());
    });

    // รวบรวมจาก cached departments
    if (this.cachedDepartments && Array.isArray(this.cachedDepartments)) {
      this.cachedDepartments.forEach(d => { if (d && d.trim()) deptSet.add(d.trim()); });
    }

    // ถ้าไม่มีให้ใช้ Master Defaults
    if (deptSet.size === 0) {
      [
        'ฝ่ายบริหารวิชาการ',
        'ฝ่ายบริหารทั่วไป',
        'ฝ่ายบริหารงบประมาณ',
        'ฝ่ายบริหารกิจการนักเรียน',
        'กลุ่มสาระการเรียนรู้ภาษาไทย',
        'กลุ่มสาระการเรียนรู้คณิตศาสตร์',
        'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี',
        'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ',
        'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',
        'ระดับปฐมวัย',
        'Oriental Culture Academy',
        'ชมรมนักร้องส่งเสริมศิลปิน'
      ].forEach(d => deptSet.add(d));
    }

    const depts = Array.from(deptSet).sort();
    container.innerHTML = depts.map(d => `
      <label class="inline-flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
        <input type="checkbox" class="stb-export-dept-item rounded text-blue-600 focus:ring-blue-500 w-4 h-4" value="${escapeHtml(d)}" checked onchange="STB_APP.onExportFilterChange()">
        <span class="text-slate-800 font-medium">${escapeHtml(d)}</span>
      </label>
    `).join('');

    const masterAll = document.getElementById('stb-export-dept-all');
    if (masterAll) masterAll.checked = true;
  },

  // สลับการเลือกทุกกลุ่มงาน / ฝ่าย
  toggleAllExportDepts: function(checked) {
    const items = document.querySelectorAll('.stb-export-dept-item');
    items.forEach(el => { el.checked = checked; });
    this.updateExportSelectionCount();
  },

  // เมื่อมีการเปลี่ยนตัวกรองใด ๆ ใน Modal
  onExportFilterChange: function() {
    const items = document.querySelectorAll('.stb-export-dept-item');
    const allChecked = items.length > 0 && Array.from(items).every(el => el.checked);
    const masterAll = document.getElementById('stb-export-dept-all');
    if (masterAll) masterAll.checked = allChecked;

    this.updateExportSelectionCount();
  },

  // ดึงรายชื่อบุคลากรที่ผ่านเงื่อนไขการติ๊กเลือกทั้งหมด
  getExportFilteredStaffList: function() {
    const source = this.allSchoolStaffList || this.allLicenseStaffList || this.currentStaffList || [];
    if (!source || source.length === 0) return [];

    // 1. กลุ่มงานที่เลือก
    const isAllDepts = document.getElementById('stb-export-dept-all')?.checked ?? false;
    const selectedDepts = new Set(
      Array.from(document.querySelectorAll('.stb-export-dept-item:checked')).map(el => el.value)
    );

    // 2. สถานะการปฏิบัติงานที่เลือก
    const includeActive = document.getElementById('stb-export-status-active')?.checked ?? true;
    const includeApplicant = document.getElementById('stb-export-status-applicant')?.checked ?? true;

    // 3. สถานะใบอนุญาต
    const licFilter = document.querySelector('input[name="stb-export-license-filter"]:checked')?.value || 'all';

    return source.filter(s => {
      // ตรวจสอบกลุ่มงาน
      const dept = (s.department || '').trim();
      if (!isAllDepts && selectedDepts.size > 0 && !selectedDepts.has(dept)) {
        return false;
      }

      // ตรวจสอบสถานะการทำงาน
      const st = (s.status || '').trim();
      const isApp = st.includes('ผู้สมัคร') || st.includes('รอการ') || st.includes('ผ่านการ');
      if (isApp && !includeApplicant) return false;
      if (!isApp && !includeActive) return false;

      // ตรวจสอบสถานะใบประกอบวิชาชีพ
      if (licFilter !== 'all') {
        const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
        if (licFilter === 'expired' && lic.status !== 'expired') return false;
        if (licFilter === 'warning' && lic.status !== 'warning') return false;
        if (licFilter === 'good' && lic.status !== 'good') return false;
      }

      return true;
    });
  },

  // อัปเดตตัวเลขสรุปจำนวนคนที่เลือกแบบสด
  updateExportSelectionCount: function() {
    const source = this.allSchoolStaffList || this.allLicenseStaffList || this.currentStaffList || [];
    const filtered = this.getExportFilteredStaffList();

    const elSelected = document.getElementById('stb-export-selected-count');
    const elTotal = document.getElementById('stb-export-total-count');

    if (elSelected) elSelected.textContent = filtered.length;
    if (elTotal) elTotal.textContent = source.length;
  },

  // สั่งส่งออก Excel ตามกลุ่มที่ติ๊กเลือก
  executeExportExcelSelected: function() {
    const doProceed = () => {
      const list = this.getExportFilteredStaffList();
      if (!list || list.length === 0) {
        this.showToast('ไม่มีรายชื่อบุคลากรที่ตรงตามเงื่อนไขที่เลือก', false);
        return;
      }
      this.closeExportModal();
      this.exportStaffListToExcelFile(list, 'รายงานบุคลากร_ตามกลุ่มที่เลือก');
    };

    if (!this.allSchoolStaffList || this.allSchoolStaffList.length <= 100) {
      this.showToast('กำลังโหลดข้อมูลบุคลากรทั้งโรงเรียน...', true);
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler((res) => {
            if (res && res.success && res.data && res.data.length > 0) {
              this.allSchoolStaffList = res.data;
              this.renderExportDepartmentCheckboxes();
              this.updateExportSelectionCount();
              doProceed();
            } else {
              doProceed();
            }
          })
          .withFailureHandler(() => doProceed())
          .getAllStaffExportData();
      } else {
        doProceed();
      }
    } else {
      doProceed();
    }
  },

  // สั่งพิมพ์ PDF ตามกลุ่มที่ติ๊กเลือก
  executeExportPdfSelected: function() {
    const doProceed = () => {
      const list = this.getExportFilteredStaffList();
      if (!list || list.length === 0) {
        this.showToast('ไม่มีรายชื่อบุคลากรที่ตรงตามเงื่อนไขที่เลือก', false);
        return;
      }
      this.closeExportModal();
      this.printStaffListToSummaryPdf(list);
    };

    if (!this.allSchoolStaffList || this.allSchoolStaffList.length <= 100) {
      this.showToast('กำลังโหลดข้อมูลบุคลากรทั้งโรงเรียน...', true);
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler((res) => {
            if (res && res.success && res.data && res.data.length > 0) {
              this.allSchoolStaffList = res.data;
              this.renderExportDepartmentCheckboxes();
              this.updateExportSelectionCount();
              doProceed();
            } else {
              doProceed();
            }
          })
          .withFailureHandler(() => doProceed())
          .getAllStaffExportData();
      } else {
        doProceed();
      }
    } else {
      doProceed();
    }
  },

  //  ฟังก์ชันส่งออกชุดข้อมูลบุคลากรที่ระบุเป็นไฟล์ Excel (.xlsx)
  exportStaffListToExcelFile: function(list, titlePrefix = 'รายงานสรุปบุคลากร') {
    if (!list || list.length === 0) {
      this.showToast('ไม่มีข้อมูลบุคลากรสำหรับส่งออก Excel', false);
      return;
    }

    if (typeof XLSX === 'undefined') {
      this.showToast('กำลังโหลดไลบรารี Excel กรุณารอ 2-3 วินาทีแล้วกดใหม่อีกครั้ง', false);
      return;
    }

    const rows = [];
    rows.push([
      'ลำดับ',
      'รหัสประจำตัว',
      'คำนำหน้า',
      'ชื่อ',
      'นามสกุล',
      'ชื่อ-นามสกุล (ภาษาอังกฤษ)',
      'ตำแหน่ง',
      'กลุ่มงาน / ฝ่าย',
      'สถานะการปฏิบัติงาน',
      'เลขประจำตัวประชาชน',
      'หนังสือเดินทาง (Passport)',
      'วันเกิด',
      'อายุ (ปี)',
      'หมายเลขโทรศัพท์',
      'อีเมล',
      'วุฒิการศึกษา',
      'เลขที่ใบประกอบวิชาชีพครู',
      'วันออกใบอนุญาต',
      'วันหมดอายุใบอนุญาต',
      'สถานะใบประกอบวิชาชีพ',
      'ระยะเวลาคงเหลือ / รายละเอียด',
      'วันเริ่มงาน / วันยื่นใบสมัคร',
      'ที่อยู่ปัจจุบัน'
    ]);

    list.forEach((s, idx) => {
      const licStatus = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      const enName = [s.firstNameEn, s.lastNameEn].filter(Boolean).join(' ').trim();
      const dynamicAge = this.calculateAgeFromBirthDate(s.birthDate);
      const calculatedAge = (dynamicAge && dynamicAge !== '-') ? dynamicAge : (s.age || '');
      
      const d = s.addressDetails || {};
      const addrComps = [];
      if (d.houseNo) addrComps.push('เลขที่ ' + d.houseNo);
      if (d.moo && d.moo !== '-') addrComps.push('หมู่ ' + d.moo);
      if (d.village) addrComps.push('หมู่บ้าน' + d.village);
      if (d.soi) addrComps.push('ซอย' + d.soi);
      if (d.building) addrComps.push('อาคาร/ชั้น ' + d.building);
      if (d.road) addrComps.push('ถ.' + d.road);
      if (d.subdistrict) addrComps.push('ต./แขวง' + d.subdistrict);
      if (d.district) addrComps.push('อ./เขต' + d.district);
      if (d.province) addrComps.push('จ.' + d.province);
      if (d.postcode) addrComps.push(d.postcode);
      const fullAddr = addrComps.length > 0 ? addrComps.join(' ') : (s.address || '');

      let statusText = 'ไม่มีข้อมูล';
      if (licStatus.status === 'expired') statusText = 'หมดอายุแล้ว';
      else if (licStatus.status === 'warning') statusText = 'ใกล้หมดอายุ';
      else if (licStatus.status === 'good') statusText = 'ปกติ';

      rows.push([
        idx + 1,
        s.staffId || '',
        s.title || '',
        s.firstName || '',
        s.lastName || '',
        enName,
        s.position || '',
        s.department || '',
        s.status || '',
        s.citizenId || '',
        s.passportNo || '',
        s.birthDate || '',
        calculatedAge,
        s.phone || '',
        s.email || '',
        s.education || '',
        s.licenseNo || '',
        s.licenseIssueDate || '',
        s.licenseExpireDate || '',
        statusText,
        licStatus.detailText || licStatus.text || '',
        s.startDate || '',
        fullAddr
      ]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);

    ws['!cols'] = [
      { wch: 6 }, { wch: 14 }, { wch: 10 }, { wch: 16 }, { wch: 18 }, { wch: 22 },
      { wch: 20 }, { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 14 },
      { wch: 10 }, { wch: 15 }, { wch: 24 }, { wch: 24 }, { wch: 20 }, { wch: 14 },
      { wch: 14 }, { wch: 16 }, { wch: 35 }, { wch: 16 }, { wch: 45 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'ข้อมูลบุคลากร');
    const todayStr = toThaiBEString(new Date()).replace(/\//g, '-');
    const fileName = titlePrefix + '_โรงเรียนสีตบุตรบำรุง_' + todayStr + '.xlsx';

    try {
      XLSX.writeFile(wb, fileName);
      this.showToast('ส่งออกไฟล์ Excel สำเร็จ (' + list.length + ' รายการ)', true);
    } catch (errWrite) {
      console.warn('XLSX.writeFile error, using Base64 fallback:', errWrite);
      try {
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        const uri = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;
        const a = document.createElement('a');
        a.href = uri;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        this.showToast('ส่งออกไฟล์ Excel สำเร็จ (' + list.length + ' รายการ)', true);
      } catch (errBase) {
        console.error('Base64 export failed:', errBase);
        this.showToast('ไม่สามารถดาวน์โหลดไฟล์ Excel ได้: ' + errBase.message, false);
      }
    }
  },

  //  ฟังก์ชันพิมพ์เอกสารสรุป PDF สำหรับชุดข้อมูลบุคลากรที่ระบุ
  printStaffListToSummaryPdf: function(list) {
    if (!list || list.length === 0) {
      this.showToast('ไม่มีข้อมูลบุคลากรสำหรับพิมพ์รายงานสรุป', false);
      return;
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write('<!DOCTYPE html><html><head><title>กำลังจัดเตรียมรายงานสรุป...</title><meta charset="utf-8"><style>body{font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, Noto Sans SC, sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#0369a1;font-size:16px;}</style></head><body><div style="text-align:center;"><div style="margin-bottom:12px;font-weight:bold;font-size:18px;"> กำลังจัดเตรียมเอกสารรายงานสรุปตามกลุ่มที่เลือก...</div><div style="font-size:13px;color:#64748b;">กำลังจัดพิมพ์เอกสาร A4 แนวนอน (' + list.length + ' รายการ)</div></div></body></html>');
      const htmlContent = this.generateAllStaffSummaryPdfHtml(list);
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } else {
      this.showToast('กรุณาอนุญาตป๊อปอัป (Popup) เพื่อเปิดหน้าต่างพิมพ์รายงานสรุป PDF', false);
    }
  },

  //  ปุ่มส่งออก Excel บน Toolbar (เปิด Modal เลือกกลุ่ม)
  exportAllStaffToExcel: function() {
    this.openExportModal('excel');
  },

  //  ปุ่มพิมพ์สรุป PDF บน Toolbar (เปิด Modal เลือกกลุ่ม)
  openAllStaffSummaryPDF: function() {
    this.openExportModal('pdf');
  },

  //  ฟังก์ชันสร้างเอกสาร HTML รายงานสรุปภาพรวมบุคลากรทั้งโรงเรียน (A4 Landscape พร้อมสถิติ KPI และตราโรงเรียน)
  generateAllStaffSummaryPdfHtml: function(list) {
    const todayBE = toThaiBEString(new Date());
    const totalCount = list.length;

    const deptMap = {};
    let activeCount = 0;
    let applicantCount = 0;
    let expiredCount = 0;
    let warningCount = 0;
    let goodCount = 0;

    list.forEach(s => {
      const dept = s.department || 'ไม่ระบุกลุ่มงาน';
      deptMap[dept] = (deptMap[dept] || 0) + 1;

      if (s.status && (s.status.includes('ผู้สมัคร') || s.status.includes('รอการ'))) {
        applicantCount++;
      } else {
        activeCount++;
      }

      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      if (lic.status === 'expired') expiredCount++;
      else if (lic.status === 'warning') warningCount++;
      else if (lic.status === 'good') goodCount++;
    });

    const deptBadges = Object.keys(deptMap).map(k =>
      '<span style="display: inline-block; padding: 2px 8px; margin: 2px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 4px; font-size: 8.5pt; color: #0369a1;">' +
        '<strong>' + escapeHtml(k) + ':</strong> ' + deptMap[k] + ' คน' +
      '</span>'
    ).join(' ');

    const tableRows = list.map((s, idx) => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      const dynamicAge = this.calculateAgeFromBirthDate(s.birthDate);
      const calculatedAge = (dynamicAge && dynamicAge !== '-') ? dynamicAge : (s.age || '-');
      let statusBadge = '<span style="color: #64748b; white-space: nowrap;">-</span>';
      if (lic.status === 'expired') {
        statusBadge = '<span style="display: inline-flex; align-items: center; white-space: nowrap; padding: 2px 7px; background: #ffe4e6; color: #9f1239; border-radius: 4px; font-weight: bold; font-size: 8pt;"><span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #e11d48; margin-right: 4px;"></span>หมดอายุ</span>';
      } else if (lic.status === 'warning') {
        statusBadge = '<span style="display: inline-flex; align-items: center; white-space: nowrap; padding: 2px 7px; background: #fef3c7; color: #92400e; border-radius: 4px; font-weight: bold; font-size: 8pt;"><span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #d97706; margin-right: 4px;"></span>ใกล้หมดอายุ</span>';
      } else if (lic.status === 'good') {
        statusBadge = '<span style="display: inline-flex; align-items: center; white-space: nowrap; padding: 2px 7px; background: #d1fae5; color: #065f46; border-radius: 4px; font-weight: bold; font-size: 8pt;"><span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #059669; margin-right: 4px;"></span>ปกติ</span>';
      }

      const bgRow = (idx % 2 === 0) ? '#ffffff' : '#f8fafc';

      return '<tr style="background: ' + bgRow + '; border-bottom: 1px solid #e2e8f0;">' +
        '<td style="padding: 4px 6px; text-align: center;">' + (idx + 1) + '</td>' +
        '<td style="padding: 4px 6px; font-family: monospace; font-weight: bold; color: #0369a1;">' + escapeHtml(s.staffId || '-') + '</td>' +
        '<td style="padding: 4px 6px; font-weight: 600;">' + escapeHtml(s.fullName || '-') + '</td>' +
        '<td style="padding: 4px 6px;">' + escapeHtml(s.position || '-') + '</td>' +
        '<td style="padding: 4px 6px;">' + escapeHtml(s.department || '-') + '</td>' +
        '<td style="padding: 4px 6px; text-align: center;">' + escapeHtml(calculatedAge) + '</td>' +
        '<td style="padding: 4px 6px; font-family: monospace;">' + escapeHtml(s.phone || '-') + '</td>' +
        '<td style="padding: 4px 6px;">' + escapeHtml(s.education || '-') + '</td>' +
        '<td style="padding: 4px 6px; font-family: monospace;">' + escapeHtml(s.licenseNo || '-') + '</td>' +
        '<td style="padding: 4px 6px; text-align: center;">' + escapeHtml(s.licenseExpireDate || '-') + '</td>' +
        '<td style="padding: 4px 6px; text-align: center;">' + statusBadge + '</td>' +
      '</tr>';
    }).join('');

    const styles = [
      '@page { size: A4 landscape; margin: 8mm; }',
      '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }',
      'body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, Noto Sans SC, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #0f172a; line-height: 1.3; font-size: 8.5pt; }',
      '.no-print { position: sticky; top: 0; background: #1e293b; color: #ffffff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 999; }',
      '.btn-print { background: #2563eb; color: #ffffff; border: none; padding: 7px 16px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px; }',
      '.btn-close { background: #475569; color: #ffffff; border: none; padding: 7px 14px; border-radius: 6px; font-size: 12px; cursor: pointer; }',
      '.report-wrapper { display: flex; justify-content: center; padding: 15px 10px; }',
      '.report-page { width: 297mm; min-height: 210mm; padding: 10mm; background: #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.08); border-radius: 4px; position: relative; }',
      '@media print { body { background: transparent !important; } .no-print { display: none !important; } .report-wrapper { padding: 0 !important; } .report-page { width: 100% !important; min-height: auto !important; padding: 0 !important; box-shadow: none !important; border-radius: 0 !important; } }'
    ].join('\n');

    return '<' + '!DOCTYPE html>\n' +
      '<' + 'html lang="th">\n' +
      '<' + 'head>\n' +
      '  <' + 'meta charset="UTF-8">\n' +
      '  <' + 'meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '  <' + 'title>รายงานสรุปภาพรวมข้อมูลบุคลากรทั้งโรงเรียน - โรงเรียนสีตบุตรบำรุง<' + '/title>\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '  <' + 'link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">\n' +
      '  <' + 'link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">\n' +
      '  <' + 'style>\n' + styles + '\n  <' + '/style>\n' +
      '<' + '/head>\n' +
      '<' + 'body>\n' +
      '  <div class="no-print">\n' +
      '    <div style="display: flex; align-items: center; gap: 10px;">\n' +
      '      <i class="fa-solid fa-file-invoice" style="font-size: 16px; color: #38bdf8;"></i>\n' +
      '      <span style="font-weight: 700; font-size: 13px;">รายงานสรุปภาพรวมข้อมูลบุคลากรทั้งโรงเรียน (A4 แนวนอน): ' + totalCount + ' รายการ</span>\n' +
      '    </div>\n' +
      '    <div style="display: flex; gap: 8px;">\n' +
      '      <button class="btn-print" onclick="window.print()"><i class="fa-solid fa-print"></i> สั่งพิมพ์เอกสาร / บันทึก PDF</button>\n' +
      '      <button class="btn-close" onclick="window.close()"> ปิดแท็บ</button>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '  <div class="report-wrapper">\n' +
      '    <div class="report-page">\n' +
      '      <!-- Header Section -->\n' +
      '      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0369a1; padding-bottom: 8px; margin-bottom: 8px;">\n' +
      '        <div style="display: flex; align-items: center; gap: 12px;">\n' +
      '          <img src="../../assets/school-logo.png" alt="ตราโรงเรียน" style="width: 50px; height: 50px; object-fit: contain;">\n' +
      '          <div>\n' +
      '            <div style="font-size: 14pt; font-weight: 800; color: #0f172a; line-height: 1.2;">โรงเรียนสีตบุตรบำรุง (Sitabutr Bamrung School)</div>\n' +
      '            <div style="font-size: 10.5pt; font-weight: 700; color: #0369a1;">รายงานสรุปภาพรวมทะเบียนประวัติบุคลากรครูและเจ้าหน้าที่</div>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '        <div style="text-align: right; font-size: 8.5pt; color: #64748b;">\n' +
      '          <div><strong>ข้อมูล ณ วันที่:</strong> ' + todayBE + '</div>\n' +
      '          <div>ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <!-- KPI Cards Summary -->\n' +
      '      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 8px; font-size: 8.5pt;">\n' +
      '        <div style="padding: 6px 10px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px;">\n' +
      '          <span style="color: #1e40af; font-weight: 600;">บุคลากรทั้งหมด:</span> <strong style="font-size: 11pt; color: #1e3a8a;">' + totalCount + '</strong> คน\n' +
      '        </div>\n' +
      '        <div style="padding: 6px 10px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 6px;">\n' +
      '          <span style="color: #065f46; font-weight: 600;">ใบอนุญาตปกติ:</span> <strong style="font-size: 11pt; color: #064e3b;">' + goodCount + '</strong> คน\n' +
      '        </div>\n' +
      '        <div style="padding: 6px 10px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px;">\n' +
      '          <span style="color: #92400e; font-weight: 600;">ใบอนุญาตใกล้หมดอายุ:</span> <strong style="font-size: 11pt; color: #78350f;">' + warningCount + '</strong> คน\n' +
      '        </div>\n' +
      '        <div style="padding: 6px 10px; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 6px;">\n' +
      '          <span style="color: #9f1239; font-weight: 600;">ใบอนุญาตหมดอายุแล้ว:</span> <strong style="font-size: 11pt; color: #881337;">' + expiredCount + '</strong> คน\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <!-- Department Badges -->\n' +
      '      <div style="margin-bottom: 8px; padding: 4px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">\n' +
      '        <span style="font-weight: bold; font-size: 8.5pt; color: #334155; margin-right: 4px;">จำแนกตามกลุ่มงาน/ฝ่าย:</span>\n' +
      '        ' + deptBadges + '\n' +
      '      </div>\n' +
      '      <!-- Main Table -->\n' +
      '      <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 12px;">\n' +
      '        <thead>\n' +
      '          <tr style="background: #0369a1; color: #ffffff;">\n' +
      '            <th style="padding: 5px 6px; width: 35px; text-align: center;">ลำดับ</th>\n' +
      '            <th style="padding: 5px 6px; width: 75px; text-align: left;">รหัส</th>\n' +
      '            <th style="padding: 5px 6px; text-align: left;">ชื่อ - นามสกุล</th>\n' +
      '            <th style="padding: 5px 6px; width: 110px; text-align: left;">ตำแหน่ง</th>\n' +
      '            <th style="padding: 5px 6px; width: 120px; text-align: left;">กลุ่มงาน / ฝ่าย</th>\n' +
      '            <th style="padding: 5px 6px; width: 40px; text-align: center;">อายุ</th>\n' +
      '            <th style="padding: 5px 6px; width: 85px; text-align: left;">เบอร์โทร</th>\n' +
      '            <th style="padding: 5px 6px; width: 120px; text-align: left;">วุฒิการศึกษา</th>\n' +
      '            <th style="padding: 5px 6px; width: 100px; text-align: left;">เลขที่ใบอนุญาต</th>\n' +
      '            <th style="padding: 5px 6px; width: 75px; text-align: center;">วันหมดอายุ</th>\n' +
      '            <th style="padding: 5px 6px; width: 85px; text-align: center;">สถานะ</th>\n' +
      '          </tr>\n' +
      '        </thead>\n' +
      '        <tbody>\n' +
      '          ' + tableRows + '\n' +
      '        </tbody>\n' +
      '      </table>\n' +
      '      <!-- Signature Section -->\n' +
      '      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 15px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 8.5pt; text-align: center;">\n' +
      '        <div>\n' +
      '          ' + ((window.SitabutrAPI && window.SitabutrAPI.renderSignatureImg) ? window.SitabutrAPI.renderSignatureImg('head_personnel') : '') + '\n' +
      '          <div style="margin-bottom: 10px;">ลงชื่อ..............................................................ผู้จัดทำรายงาน</div>\n' +
      '          <div>' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_personnel', 'หัวหน้าฝ่ายบริหารงานบุคคลและงบประมาณ').formattedName : '( .............................................................. )') + '</div>\n' +
      '          <div style="color: #64748b; margin-top: 2px;">' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_personnel', 'เจ้าหน้าที่ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง').title : 'เจ้าหน้าที่ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง') + '</div>\n' +
      '          <div style="color: #94a3b8; font-size: 8pt; margin-top: 1px;">วันที่ ........ / ........ / ................</div>\n' +
      '        </div>\n' +
      '        <div>\n' +
      '          ' + ((window.SitabutrAPI && window.SitabutrAPI.renderSignatureImg) ? window.SitabutrAPI.renderSignatureImg('director') : '') + '\n' +
      '          <div style="margin-bottom: 10px;">ลงชื่อ..............................................................ผู้ตรวจรับรอง / ผู้อนุมัติ</div>\n' +
      '          <div>' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง').formattedName : '( .............................................................. )') + '</div>\n' +
      '          <div style="color: #64748b; margin-top: 2px;">' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง').title : 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง') + '</div>\n' +
      '          <div style="color: #94a3b8; font-size: 8pt; margin-top: 1px;">วันที่ ........ / ........ / ................</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '<' + '/body>\n' +
      '<' + '/html>';
  },

  //  ส่งออกรายงานแจ้งเตือนใบอนุญาตประกอบวิชาชีพเป็นไฟล์ Excel
  exportLicenseAlertToExcel: function() {
    const list = this.allLicenseStaffList || this.currentStaffList || [];
    if (!list || list.length === 0) {
      this.showToast('ไม่มีข้อมูลสำหรับส่งออก Excel', false);
      return;
    }

    if (typeof XLSX === 'undefined') {
      this.showToast('กำลังโหลดไลบรารี Excel กรุณารอ 2-3 วินาทีแล้วกดใหม่', false);
      return;
    }

    const filterKey = this.currentLicenseAlertFilter || 'all';
    const filtered = list.filter(s => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      if (filterKey === 'expired') return lic.status === 'expired';
      if (filterKey === 'warning') return lic.status === 'warning';
      if (filterKey === 'none') return lic.status === 'none';
      return lic.status === 'expired' || lic.status === 'warning' || lic.status === 'none';
    });

    if (filtered.length === 0) {
      this.showToast('ไม่พบรายชื่อในหมวดที่เลือกสำหรับส่งออก Excel', false);
      return;
    }

    const rows = [];
    rows.push([
      'ลำดับ',
      'รหัสพนักงาน',
      'ชื่อ - นามสกุล',
      'ตำแหน่ง',
      'กลุ่มงาน / ฝ่าย',
      'หมายเลขโทรศัพท์',
      'เลขที่ใบประกอบวิชาชีพ',
      'วันออกใบอนุญาต',
      'วันหมดอายุใบอนุญาต',
      'สถานะ',
      'ระยะเวลาคงเหลือ / วันที่หมดอายุ'
    ]);

    filtered.forEach((s, idx) => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      let stName = 'ไม่มีข้อมูลวันหมดอายุ';
      if (lic.status === 'expired') stName = 'หมดอายุแล้ว';
      else if (lic.status === 'warning') stName = 'ใกล้หมดอายุ';

      rows.push([
        idx + 1,
        s.staffId || '',
        s.fullName || '',
        s.position || '',
        s.department || '',
        s.phone || '',
        s.licenseNo || '',
        s.licenseIssueDate || '',
        s.licenseExpireDate || '',
        stName,
        lic.detailText || lic.text || ''
      ]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);

    ws['!cols'] = [
      { wch: 6 }, { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 22 },
      { wch: 15 }, { wch: 22 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 40 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อต่ออายุใบประกอบวิชาชีพ');
    const todayStr = toThaiBEString(new Date()).replace(/\//g, '-');
    const fileName = 'รายงานติดตามใบประกอบวิชาชีพ_โรงเรียนสีตบุตรบำรุง_' + todayStr + '.xlsx';

    try {
      XLSX.writeFile(wb, fileName);
      this.showToast('ส่งออก Excel รายชื่อติดตามใบประกอบวิชาชีพสำเร็จ (' + filtered.length + ' รายการ)', true);
    } catch (errWrite) {
      console.warn('XLSX.writeFile error, using Base64 fallback:', errWrite);
      try {
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        const uri = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;
        const a = document.createElement('a');
        a.href = uri;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        this.showToast('ส่งออก Excel รายชื่อติดตามใบประกอบวิชาชีพสำเร็จ (' + filtered.length + ' รายการ)', true);
      } catch (errBase) {
        console.error('Base64 export failed:', errBase);
        this.showToast('ไม่สามารถดาวน์โหลดไฟล์ Excel ได้: ' + errBase.message, false);
      }
    }
  },

  //  พิมพ์รายงานแจ้งเตือนใบอนุญาตประกอบวิชาชีพเป็น PDF (A4 แนวนอน)
  openLicenseAlertSummaryPDF: function() {
    const list = this.allLicenseStaffList || this.currentStaffList || [];
    if (!list || list.length === 0) {
      this.showToast('ไม่มีข้อมูลสำหรับพิมพ์รายงาน PDF', false);
      return;
    }

    const filterKey = this.currentLicenseAlertFilter || 'all';
    const filtered = list.filter(s => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      if (filterKey === 'expired') return lic.status === 'expired';
      if (filterKey === 'warning') return lic.status === 'warning';
      if (filterKey === 'none') return lic.status === 'none';
      return lic.status === 'expired' || lic.status === 'warning' || lic.status === 'none';
    });

    if (filtered.length === 0) {
      this.showToast('ไม่พบรายชื่อในหมวดที่เลือกสำหรับพิมพ์รายงาน', false);
      return;
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const htmlContent = this.generateLicenseAlertSummaryPdfHtml(filtered);
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } else {
      this.showToast('กรุณาอนุญาตป๊อปอัป (Popup) เพื่อเปิดหน้าต่างพิมพ์รายงานสรุป PDF', false);
    }
  },

  //  ฟังก์ชันสร้างเอกสาร HTML รายงานติดตามใบประกอบวิชาชีพ (A4 Landscape พร้อมสถิติ KPI)
  generateLicenseAlertSummaryPdfHtml: function(list) {
    const todayBE = toThaiBEString(new Date());
    const thresholdText = (this.licenseAlertMonths === 6) ? 'เตือนล่วงหน้า 6 เดือน (180 วัน)' : 'เตือนล่วงหน้า 3 เดือน (90 วัน)';

    let expiredCount = 0;
    let warningCount = 0;
    let noneCount = 0;

    list.forEach(s => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      if (lic.status === 'expired') expiredCount++;
      else if (lic.status === 'warning') warningCount++;
      else noneCount++;
    });

    const tableRows = list.map((s, idx) => {
      const lic = this.getLicenseStatus(s.licenseExpireDate, s.licenseIssueDate);
      let statusBadge = '<span style="color: #64748b; white-space: nowrap;">ไม่มีข้อมูล</span>';
      if (lic.status === 'expired') {
        statusBadge = '<span style="display: inline-flex; align-items: center; white-space: nowrap; padding: 2px 7px; background: #ffe4e6; color: #9f1239; border-radius: 4px; font-weight: bold; font-size: 8pt;"><span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #e11d48; margin-right: 4px;"></span>หมดอายุแล้ว</span>';
      } else if (lic.status === 'warning') {
        statusBadge = '<span style="display: inline-flex; align-items: center; white-space: nowrap; padding: 2px 7px; background: #fef3c7; color: #92400e; border-radius: 4px; font-weight: bold; font-size: 8pt;"><span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #d97706; margin-right: 4px;"></span>ใกล้หมดอายุ</span>';
      }

      const bgRow = (idx % 2 === 0) ? '#ffffff' : '#f8fafc';

      return '<tr style="background: ' + bgRow + '; border-bottom: 1px solid #e2e8f0;">' +
        '<td style="padding: 5px 6px; text-align: center;">' + (idx + 1) + '</td>' +
        '<td style="padding: 5px 6px; font-family: monospace; font-weight: bold; color: #0369a1;">' + escapeHtml(s.staffId || '-') + '</td>' +
        '<td style="padding: 5px 6px; font-weight: 600;">' + escapeHtml(s.fullName || '-') + '</td>' +
        '<td style="padding: 5px 6px;">' + escapeHtml(s.position || '-') + '</td>' +
        '<td style="padding: 5px 6px;">' + escapeHtml(s.department || '-') + '</td>' +
        '<td style="padding: 5px 6px; font-family: monospace;">' + escapeHtml(s.phone || '-') + '</td>' +
        '<td style="padding: 5px 6px; font-family: monospace;">' + escapeHtml(s.licenseNo || '-') + '</td>' +
        '<td style="padding: 5px 6px; text-align: center;">' + escapeHtml(s.licenseIssueDate || '-') + '</td>' +
        '<td style="padding: 5px 6px; text-align: center;">' + escapeHtml(s.licenseExpireDate || '-') + '</td>' +
        '<td style="padding: 5px 6px; text-align: center;">' + statusBadge + '</td>' +
        '<td style="padding: 5px 6px; font-size: 8pt; color: #334155;">' + escapeHtml(lic.detailText || lic.text || '-') + '</td>' +
      '</tr>';
    }).join('');

    const styles = [
      '@page { size: A4 landscape; margin: 8mm; }',
      '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }',
      'body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, Noto Sans SC, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #0f172a; line-height: 1.3; font-size: 8.5pt; }',
      '.no-print { position: sticky; top: 0; background: #1e293b; color: #ffffff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 999; }',
      '.btn-print { background: #2563eb; color: #ffffff; border: none; padding: 7px 16px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px; }',
      '.btn-close { background: #475569; color: #ffffff; border: none; padding: 7px 14px; border-radius: 6px; font-size: 12px; cursor: pointer; }',
      '.report-wrapper { display: flex; justify-content: center; padding: 15px 10px; }',
      '.report-page { width: 297mm; min-height: 210mm; padding: 10mm; background: #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.08); border-radius: 4px; position: relative; }',
      '@media print { body { background: transparent !important; } .no-print { display: none !important; } .report-wrapper { padding: 0 !important; } .report-page { width: 100% !important; min-height: auto !important; padding: 0 !important; box-shadow: none !important; border-radius: 0 !important; } }'
    ].join('\n');

    return '<' + '!DOCTYPE html>\n' +
      '<' + 'html lang="th">\n' +
      '<' + 'head>\n' +
      '  <' + 'meta charset="UTF-8">\n' +
      '  <' + 'meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '  <' + 'title>รายงานติดตามใบอนุญาตประกอบวิชาชีพครู - โรงเรียนสีตบุตรบำรุง<' + '/title>\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '  <' + 'link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '  <' + 'link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">\n' +
      '  <' + 'link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">\n' +
      '  <' + 'style>\n' + styles + '\n  <' + '/style>\n' +
      '<' + '/head>\n' +
      '<' + 'body>\n' +
      '  <div class="no-print">\n' +
      '    <div style="display: flex; align-items: center; gap: 10px;">\n' +
      '      <i class="fa-solid fa-id-card-clip" style="font-size: 16px; color: #fbbf24;"></i>\n' +
      '      <span style="font-weight: 700; font-size: 13px;">รายงานติดตามใบอนุญาตประกอบวิชาชีพครู (' + thresholdText + '): ' + list.length + ' รายการ</span>\n' +
      '    </div>\n' +
      '    <div style="display: flex; gap: 8px;">\n' +
      '      <button class="btn-print" onclick="window.print()"><i class="fa-solid fa-print"></i> สั่งพิมพ์เอกสาร / บันทึก PDF</button>\n' +
      '      <button class="btn-close" onclick="window.close()"> ปิดแท็บ</button>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '  <div class="report-wrapper">\n' +
      '    <div class="report-page">\n' +
      '      <!-- Header Section -->\n' +
      '      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #d97706; padding-bottom: 8px; margin-bottom: 8px;">\n' +
      '        <div style="display: flex; align-items: center; gap: 12px;">\n' +
      '          <img src="../../assets/school-logo.png" alt="ตราโรงเรียน" style="width: 50px; height: 50px; object-fit: contain;">\n' +
      '          <div>\n' +
      '            <div style="font-size: 14pt; font-weight: 800; color: #0f172a; line-height: 1.2;">โรงเรียนสีตบุตรบำรุง (Sitabutr Bamrung School)</div>\n' +
      '            <div style="font-size: 10.5pt; font-weight: 700; color: #b45309;">รายงานสรุปผลการติดตามและแจ้งเตือนใบอนุญาตประกอบวิชาชีพครู (' + thresholdText + ')</div>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '        <div style="text-align: right; font-size: 8.5pt; color: #64748b;">\n' +
      '          <div><strong>ข้อมูล ณ วันที่:</strong> ' + todayBE + '</div>\n' +
      '          <div>ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <!-- KPI Cards Summary -->\n' +
      '      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 8px; font-size: 8.5pt;">\n' +
      '        <div style="padding: 6px 10px; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 6px;">\n' +
      '          <span style="color: #9f1239; font-weight: 600;"><span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #e11d48; margin-right: 4px; vertical-align: middle;"></span>หมดอายุแล้ว (ต้องต่ออายุทันที):</span> <strong style="font-size: 11pt; color: #881337;">' + expiredCount + '</strong> คน\n' +
      '        </div>\n' +
      '        <div style="padding: 6px 10px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px;">\n' +
      '          <span style="color: #92400e; font-weight: 600;"><span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #d97706; margin-right: 4px; vertical-align: middle;"></span>ใกล้หมดอายุ (ควรเตรียมเอกสาร):</span> <strong style="font-size: 11pt; color: #78350f;">' + warningCount + '</strong> คน\n' +
      '        </div>\n' +
      '        <div style="padding: 6px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">\n' +
      '          <span style="color: #475569; font-weight: 600;"><span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; margin-right: 4px; vertical-align: middle;"></span>ยังไม่ระบุวันหมดอายุ:</span> <strong style="font-size: 11pt; color: #1e293b;">' + noneCount + '</strong> คน\n' +
      '        </div>\n' +
      '      </div>\n' +
      '      <!-- Recommendation Box -->\n' +
      '      <div style="margin-bottom: 8px; padding: 4px 8px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; font-size: 8pt; color: #92400e;">\n' +
      '        <i class="fa-solid fa-circle-info"></i> <strong>คำแนะนำ:</strong> ครูผู้สอนสามารถยื่นขอต่ออายุใบอนุญาตประกอบวิชาชีพออนไลน์ผ่านระบบ KSP Self-Service ของคุรุสภา (ksp.or.th) ล่วงหน้าได้ 180 วัน\n' +
      '      </div>\n' +
      '      <!-- Main Table -->\n' +
      '      <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 12px;">\n' +
      '        <thead>\n' +
      '          <tr style="background: #b45309; color: #ffffff;">\n' +
      '            <th style="padding: 5px 6px; width: 35px; text-align: center;">ลำดับ</th>\n' +
      '            <th style="padding: 5px 6px; width: 75px; text-align: left;">รหัส</th>\n' +
      '            <th style="padding: 5px 6px; text-align: left;">ชื่อ - นามสกุล</th>\n' +
      '            <th style="padding: 5px 6px; width: 110px; text-align: left;">ตำแหน่ง</th>\n' +
      '            <th style="padding: 5px 6px; width: 120px; text-align: left;">กลุ่มงาน / ฝ่าย</th>\n' +
      '            <th style="padding: 5px 6px; width: 85px; text-align: left;">เบอร์โทร</th>\n' +
      '            <th style="padding: 5px 6px; width: 100px; text-align: left;">เลขที่ใบอนุญาต</th>\n' +
      '            <th style="padding: 5px 6px; width: 75px; text-align: center;">วันออกบัตร</th>\n' +
      '            <th style="padding: 5px 6px; width: 75px; text-align: center;">วันหมดอายุ</th>\n' +
      '            <th style="padding: 5px 6px; width: 85px; text-align: center;">สถานะ</th>\n' +
      '            <th style="padding: 5px 6px; text-align: left;">ระยะเวลาคงเหลือ / รายละเอียด</th>\n' +
      '          </tr>\n' +
      '        </thead>\n' +
      '        <tbody>\n' +
      '          ' + tableRows + '\n' +
      '        </tbody>\n' +
      '      </table>\n' +
      '      <!-- Signature Section -->\n' +
      '      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 15px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 8.5pt; text-align: center;">\n' +
      '        <div>\n' +
      '          ' + ((window.SitabutrAPI && window.SitabutrAPI.renderSignatureImg) ? window.SitabutrAPI.renderSignatureImg('head_personnel') : '') + '\n' +
      '          <div style="margin-bottom: 10px;">ลงชื่อ..............................................................ผู้ตรวจรายงานฝ่ายบุคคล</div>\n' +
      '          <div>' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_personnel', 'หัวหน้าฝ่ายบริหารงานบุคคลและงบประมาณ').formattedName : '( .............................................................. )') + '</div>\n' +
      '          <div style="color: #64748b; margin-top: 2px;">' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_personnel', 'เจ้าหน้าที่ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง').title : 'เจ้าหน้าที่ฝ่ายบริหารงานบุคคล โรงเรียนสีตบุตรบำรุง') + '</div>\n' +
      '          <div style="color: #94a3b8; font-size: 8pt; margin-top: 1px;">วันที่ ........ / ........ / ................</div>\n' +
      '        </div>\n' +
      '        <div>\n' +
      '          ' + ((window.SitabutrAPI && window.SitabutrAPI.renderSignatureImg) ? window.SitabutrAPI.renderSignatureImg('director') : '') + '\n' +
      '          <div style="margin-bottom: 10px;">ลงชื่อ..............................................................ผู้ตรวจรับทราบ / ผู้อนุมัติ</div>\n' +
      '          <div>' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง').formattedName : '( .............................................................. )') + '</div>\n' +
      '          <div style="color: #64748b; margin-top: 2px;">' + ((window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง').title : 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง') + '</div>\n' +
      '          <div style="color: #94a3b8; font-size: 8pt; margin-top: 1px;">วันที่ ........ / ........ / ................</div>\n' +
      '        </div>\n' +
      '      </div>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '<' + '/body>\n' +
      '<' + '/html>';
  }
};

window.STB_APP = STB_APP;

//  UNIVERSAL ZERO-FAILURE EVENT DELEGATOR (Capture Phase)
// Intercepts all clicks on buttons, cards, navigation, and language switchers
// Bypasses any iframe sandbox, CSP, or inline onclick restrictions 100%
document.addEventListener('click', function(e) {
  const target = e.target;
  if (!target) return;

  const btn = target.closest('button, a, [data-action], .stb-quick-btn, .stb-lang-btn, header .cursor-pointer, [id^="stb-"]');
  if (!btn) return;

  const action = btn.getAttribute('data-action');
  const id = btn.id;

  if (id === 'stb-quick-apply' || action === 'apply') {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.switchView('apply');
  } else if (id === 'stb-quick-staff' || action === 'staff') {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.accessStaffManagement();
  } else if (id === 'stb-nav-home' || id === 'stb-nav-brand' || action === 'dashboard' || btn.closest('header .cursor-pointer')) {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.switchView('dashboard');
  } else if (id === 'stb-lang-th' || action === 'lang-th') {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.setLanguage('th');
  } else if (id === 'stb-lang-en' || action === 'lang-en') {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.setLanguage('en');
  } else if (id === 'stb-lang-zh' || action === 'lang-zh') {
    e.preventDefault();
    e.stopPropagation();
    STB_APP.setLanguage('zh');
  }
}, true);

function bootStbApp() {
  try {
    STB_APP.init();
    if (window.SitabutrFormGate && window.SitabutrSSO && window.SitabutrSSO.getMode() === 'apply') {
      window.SitabutrFormGate.initGate('hr_apply');
    }
  } catch (err) {
    console.error('STB_APP bootstrap error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootStbApp);
} else {
  bootStbApp();
}
