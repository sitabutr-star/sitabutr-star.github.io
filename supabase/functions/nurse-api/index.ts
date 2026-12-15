import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { notifyTeachersWithPush } from "../_shared/staff-push.ts";
import { notifyParentsWithPush } from "../_shared/notify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
}

function normalizeStudentId(v: unknown): string {
  let s = String(v ?? "").trim();
  if (s.startsWith("'")) s = s.slice(1).trim();
  if (/^\d+$/.test(s) && s.length < 5) s = s.padStart(5, "0");
  return s;
}

function getRoomSortKey(roomName: string): number {
  const s = String(roomName || "").trim();
  let base = 900;
  if (s.includes("เตรียม")) base = 100;
  else if (s.startsWith("อ.")) base = 200;
  else if (s.startsWith("ป.")) base = 300;
  else if (s.startsWith("ม.")) base = 400;
  const nums = s.match(/\d+/g) || ["0", "0"];
  return base * 1000 + parseInt(nums[0] || "0", 10) * 100 + parseInt(nums[1] || "0", 10);
}

function computeBmiStatus(bmi: number): string {
  if (!bmi || isNaN(bmi)) return "-";
  if (bmi < 14.5) return "ผอม";
  if (bmi < 18.5) return "ค่อนข้างผอม";
  if (bmi < 23.0) return "สมส่วน";
  if (bmi < 25.0) return "ท้วม";
  return "อ้วน";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const rawAction = String(body?.action || "");
    const rawArgs = Array.isArray(body?.args) ? body.args : [];
    const subAction = rawAction === "apiGateway" ? String(rawArgs[0] || "") : rawAction;
    const payload = (rawAction === "apiGateway" ? (rawArgs[1] || {}) : (rawArgs[0] || {})) as Record<string, unknown>;
    const sb = getSupabase();

    const respond = (result: unknown) => json({ ok: true, result });

    switch (subAction) {
      case "clearCache":
        return respond({ success: true, message: "ล้างแคชเรียบร้อยแล้ว" });

      case "getClassrooms": {
        const { data, error } = await sb.from("students").select("room");
        if (error) throw error;
        const rooms = Array.from(
          new Set((data || []).map((r) => String(r.room || "").trim()).filter(Boolean)),
        ).sort((a, b) => getRoomSortKey(a) - getRoomSortKey(b));
        return respond({ success: true, data: rooms });
      }

      case "getStudents": {
        const query = String(payload.query || "").trim().toLowerCase();
        const targetGrade = String(payload.grade || "").trim();
        const page = parseInt(String(payload.page || "1"), 10) || 1;
        const pageSize = parseInt(String(payload.pageSize || "50"), 10) || 50;

        let q = sb
          .from("students")
          .select("student_id, seat_no, prefix, first_name, last_name, room, gender, nickname, phone, health_json, parent_json");
        if (targetGrade && targetGrade !== "ALL") {
          q = q.eq("room", targetGrade);
        }
        const { data, error } = await q.order("room").order("seat_no");
        if (error) throw error;

        let list = (data || []).map((s) => {
          const hj = (s.health_json || {}) as Record<string, unknown>;
          const pj = (s.parent_json || {}) as Record<string, unknown>;
          return {
            studentId: normalizeStudentId(s.student_id),
            fullName: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
            nickname: String(s.nickname || ""),
            gender: String(s.gender || "ชาย"),
            birthDate: String(hj.birthDate || ""),
            race: String(hj.race || "ไทย"),
            nationality: String(hj.nationality || "ไทย"),
            gradeRoom: String(s.room || ""),
            chronicDisease: String(hj.chronicDisease || "-"),
            drugAllergy: String(hj.drugAllergy || "-"),
            foodChemicalAllergy: String(hj.foodChemicalAllergy || "-"),
            dailyMedication: String(hj.dailyMedication || "-"),
            emergencyMedication: String(hj.emergencyMedication || "-"),
            emergencyHospital: String(hj.emergencyHospital || "-"),
            accidentInsurance: String(hj.accidentInsurance || "-"),
            insuranceHospital: String(hj.insuranceHospital || "-"),
            medicalExpenseConsent: String(hj.medicalExpenseConsent || "-"),
            parentPhone: String(s.phone || pj.phone || "-"),
            address: String(pj.address || "-"),
          };
        });

        if (query) {
          const tokens = query.split(/\s+/).filter(Boolean);
          list = list.filter((s) => {
            const hay = `${s.studentId} ${s.fullName} ${s.nickname} ${s.gradeRoom}`.toLowerCase();
            return tokens.every((t) => hay.includes(t));
          });
        }

        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const sliced = list.slice((page - 1) * pageSize, page * pageSize);

        return respond({
          success: true,
          data: {
            students: sliced,
            pagination: { page, pageSize, total, totalPages },
          },
        });
      }

      case "getPersonnel": {
        const query = String(payload.query || "").trim().toLowerCase();
        const dept = String(payload.department || "").trim().toLowerCase();
        const { data, error } = await sb.from("teachers").select("*").order("teacher_id");
        if (error) throw error;
        let list = (data || []).map((t) => ({
          staffId: String(t.teacher_id || ""),
          personnelId: String(t.teacher_id || ""),
          fullName: String(t.full_name || `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim()),
          position: String(t.position || "ครู/บุคลากร"),
          department: String(t.department || "โรงเรียนสีตบุตรบำรุง"),
          phone: String(t.phone || "-"),
        }));
        if (dept && dept !== "all") {
          list = list.filter((p) => p.department.toLowerCase().includes(dept));
        }
        if (query) {
          list = list.filter((p) =>
            `${p.staffId} ${p.fullName} ${p.position} ${p.department}`.toLowerCase().includes(query),
          );
        }
        return respond({ success: true, data: list, personnel: list });
      }

      case "getMedicineCatalog": {
        const { data, error } = await sb.from("nurse_medicines").select("*").order("id");
        if (error) throw error;
        const list = (data || []).map((m) => ({
          medId: m.id,
          name: m.name,
          category: m.category,
          stockQty: m.stock,
          unit: m.unit,
          minThreshold: m.min_stock,
          isLowStock: m.stock <= m.min_stock,
        }));
        return respond({ success: true, data: list });
      }

      case "updateMedicineStock": {
        const medId = String(payload.medId || payload.id || "").trim();
        const stock = parseInt(String(payload.stockQty ?? payload.stock ?? 0), 10);
        if (!medId) throw new Error("ไม่พบรหัสยา");
        const { error } = await sb
          .from("nurse_medicines")
          .update({ stock, updated_at: new Date().toISOString() })
          .eq("id", medId);
        if (error) throw error;
        return respond({ success: true, message: "อัปเดตคลังยาเรียบร้อยแล้ว" });
      }

      case "saveInfirmaryVisit":
      case "updateInfirmaryVisit": {
        const visitId = String(payload.visitId || `VIS-${Date.now()}`);
        const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
        const ts = String(payload.timestamp || nowStr);
        const vDate = /^\d{4}-\d{2}-\d{2}/.test(ts) ? ts.slice(0, 10) : new Date().toISOString().slice(0, 10);
        const row = {
          id: visitId,
          visit_date: vDate,
          visit_time: ts,
          patient_type: String(payload.personType || payload.patientType || "นักเรียน"),
          student_id: normalizeStudentId(payload.codeId || payload.studentId || ""),
          patient_name: String(payload.fullName || payload.patientName || ""),
          room: String(payload.classOrDept || payload.room || ""),
          symptoms: String(payload.symptoms || ""),
          treatment: String(payload.treatment || ""),
          medicines_json: Array.isArray(payload.medicines)
            ? payload.medicines
            : [{ name: String(payload.medicineGiven || ""), qty: Number(payload.quantity || 0) }],
          disposition: String(payload.status || payload.disposition || "รับยา/กลับห้องเรียน"),
          staff_name: String(payload.recorder || payload.staffName || ""),
          notes: String(payload.note || ""),
          raw_json: { ...payload, visitId, timestamp: ts },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("nurse_infirmary_visits").upsert(row, { onConflict: "id" });
        if (error) throw error;
        // Decrement medicine stock atomically
        for (const med of row.medicines_json as Array<Record<string, unknown>>) {
          const mName = String(med.name || med.medicineId || "").trim();
          const mQty = Math.max(1, Number(med.qty || 1));
          if (mName && Number(med.qty || 0) > 0) {
            try { await sb.rpc("decrement_medicine_stock", { p_med_id: mName, p_qty: mQty }); } catch (_e) {}
          }
        }
        // Notify homeroom teacher if student is sent home or resting in bed
        if (/กลับบ้าน|นอนพัก|ส่งต่อ/i.test(row.disposition) && row.room) {
          try {
            const { data: cls } = await sb.from("classrooms").select("homeroom_teacher_1_id, homeroom_teacher_2_id").eq("room", row.room).maybeSingle();
            const tids = [cls?.homeroom_teacher_1_id, cls?.homeroom_teacher_2_id].map((x) => String(x || "").trim()).filter(Boolean);
            if (tids.length > 0) {
              await notifyTeachersWithPush(sb, {
                teacherIds: tids,
                title: `🏥 แจ้งเตือนห้องพยาบาล (${row.room})`,
                body: `${row.patient_name}: ${row.symptoms || "-"} → ${row.disposition}`,
                category: "nurse",
                url: "./#nurse",
                tag: `nurse-${visitId}`,
                payload: { visitId, room: row.room, studentId: row.student_id },
              });
            }
          } catch (_e) {}
        }
        // Notify parent whenever a student visits the infirmary
        if (row.student_id && !/บุคลากร|ครู|เจ้าหน้าที่/i.test(row.patient_type)) {
          await notifyParentsWithPush(sb, {
            studentIds: [row.student_id],
            title: "🏥 แจ้งเตือนห้องพยาบาลโรงเรียน",
            body: `${row.patient_name || row.student_id} (${row.room || "-"}) อาการ: ${row.symptoms || "-"} → ${row.disposition}`,
            category: "nurse",
            url: "./",
            tag: `parent-nurse-${visitId}`,
            payload: { visitId, studentId: row.student_id, room: row.room, disposition: row.disposition },
          });
        }
        return respond({ success: true, visitId, data: { visitId, ...row.raw_json } });
      }

      case "getInfirmaryVisits": {
        const page = parseInt(String(payload.page || "1"), 10) || 1;
        const pageSize = parseInt(String(payload.pageSize || "20"), 10) || 20;
        const query = String(payload.query || "").trim().toLowerCase();
        const statusFilter = String(payload.status || "ALL");

        const { data, error } = await sb
          .from("nurse_infirmary_visits")
          .select("*")
          .order("visit_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(2000);
        if (error) throw error;

        let records = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const med0 = Array.isArray(r.medicines_json) && r.medicines_json[0] ? r.medicines_json[0] : {};
          const vTime = String(r.visit_time || "").trim();
          const ts = vTime.length > 10 ? vTime : (r.visit_date ? `${r.visit_date}${vTime ? " " + vTime : ""}` : "");
          return {
            visitId: r.id,
            timestamp: ts,
            personType: r.patient_type,
            codeId: r.student_id,
            fullName: r.patient_name,
            classOrDept: r.room,
            symptoms: r.symptoms,
            treatment: r.treatment,
            medicineGiven: String(raw.medicineGiven ?? raw.Medicine_Given ?? med0.name ?? ""),
            quantity: Number(raw.quantity ?? raw.Quantity ?? med0.qty ?? 0),
            bedNumber: String(raw.bedNumber ?? raw.Bed_Number ?? ""),
            restStart: String(raw.restStart ?? raw.Rest_Start ?? ""),
            restEnd: String(raw.restEnd ?? raw.Rest_End ?? ""),
            status: r.disposition,
            recorder: r.staff_name,
          };
        });

        if (statusFilter && statusFilter !== "ALL") {
          records = records.filter((v) => v.status === statusFilter);
        }
        if (query) {
          records = records.filter((v) =>
            `${v.visitId} ${v.codeId} ${v.fullName} ${v.classOrDept} ${v.symptoms}`.toLowerCase().includes(query),
          );
        }
        const total = records.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        return respond({
          success: true,
          data: {
            records: records.slice((page - 1) * pageSize, page * pageSize),
            pagination: { page, pageSize, total, totalRecords: total, totalPages },
          },
        });
      }

      case "deleteInfirmaryVisit": {
        const visitId = String(payload.visitId || payload.id || "").trim();
        if (!visitId) throw new Error("ไม่พบรหัสการรักษา");
        const { error } = await sb.from("nurse_infirmary_visits").delete().eq("id", visitId);
        if (error) throw error;
        return respond({ success: true, message: "ลบรายการเรียบร้อยแล้ว" });
      }

      case "getInfirmaryDashboardStats": {
        const { data, error } = await sb
          .from("nurse_infirmary_visits")
          .select("visit_date, disposition, symptoms");
        if (error) throw error;
        const today = new Date().toISOString().slice(0, 10);
        const monthPrefix = today.slice(0, 7);
        const rows = data || [];
        const symMap: Record<string, number> = {};
        for (const r of rows) {
          const s = String(r.symptoms || "").split(/[,;\n\r/|•\-\t]| และ | กับ /)[0].trim();
          const key = s && s !== "-" ? s.slice(0, 30) : "อาการทั่วไป";
          symMap[key] = (symMap[key] || 0) + 1;
        }
        const sortedSym = Object.entries(symMap)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count);
        const topSymptoms = sortedSym.length <= 7
          ? sortedSym
          : [
              ...sortedSym.slice(0, 6),
              { name: "อื่นๆ", count: sortedSym.slice(6).reduce((acc, it) => acc + it.count, 0) },
            ];
        const inBedCount = rows.filter((r) => String(r.disposition || "").includes("พัก")).length;
        return respond({
          success: true,
          data: {
            totalVisits: rows.length,
            todayVisits: rows.filter((r) => String(r.visit_date) === today).length,
            monthVisits: rows.filter((r) => String(r.visit_date || "").startsWith(monthPrefix)).length,
            inBedCount,
            restingNow: inBedCount,
            sentHome: rows.filter((r) => String(r.disposition || "").includes("กลับบ้าน")).length,
            topSymptoms,
          },
        });
      }

      case "saveBmiRecord":
      case "updateBmiRecord": {
        const recordId = String(payload.recordId || payload.id || `BMI-${Date.now()}`);
        const w = parseFloat(String(payload.weightKg ?? payload.weight ?? 0)) || 0;
        const h = parseFloat(String(payload.heightCm ?? payload.height ?? 0)) || 0;
        const bmi = h > 0 ? Math.round((w / ((h / 100) * (h / 100))) * 100) / 100 : 0;
        const status = String(payload.bmiStatus || computeBmiStatus(bmi));
        const row = {
          id: recordId,
          academic_year: String(payload.academicYear || "2569"),
          term: String(payload.term || "1"),
          measure_date: new Date().toISOString().slice(0, 10),
          student_id: normalizeStudentId(payload.studentId || ""),
          student_name: String(payload.fullName || ""),
          room: String(payload.gradeRoom || ""),
          gender: String(payload.gender || ""),
          weight_kg: w,
          height_cm: h,
          bmi,
          nutrition_status: status,
          raw_json: { ...payload, recordId, bmiValue: bmi, bmiStatus: status },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("nurse_bmi_records").upsert(row, { onConflict: "id" });
        if (error) throw error;
        return respond({ success: true, recordId, data: row.raw_json });
      }

      case "getBmiRecords": {
        const page = parseInt(String(payload.page || "1"), 10) || 1;
        const pageSize = parseInt(String(payload.pageSize || "50"), 10) || 50;
        const query = String(payload.query || "").trim().toLowerCase();
        const grade = String(payload.grade || "ALL");

        const { data, error } = await sb
          .from("nurse_bmi_records")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000);
        if (error) throw error;

        let records = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          return {
            recordId: r.id,
            timestamp: r.measure_date,
            studentId: r.student_id,
            fullName: r.student_name,
            gradeRoom: r.room,
            gender: r.gender,
            recordMonth: String(raw.recordMonth ?? raw.Record_Month ?? ""),
            academicYear: r.academic_year,
            weightKg: r.weight_kg,
            heightCm: r.height_cm,
            bmiValue: r.bmi,
            bmiStatus: r.nutrition_status,
            note: String(raw.note ?? raw.Note ?? ""),
            recorder: String(raw.recorder ?? raw.Recorder ?? ""),
          };
        });
        if (grade && grade !== "ALL") records = records.filter((r) => r.gradeRoom === grade);
        if (query) {
          records = records.filter((r) =>
            `${r.studentId} ${r.fullName} ${r.gradeRoom}`.toLowerCase().includes(query),
          );
        }
        const total = records.length;
        return respond({
          success: true,
          data: {
            records: records.slice((page - 1) * pageSize, page * pageSize),
            pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
          },
        });
      }

      case "deleteBmiRecord": {
        const recordId = String(payload.recordId || payload.id || "").trim();
        if (!recordId) throw new Error("ไม่พบรหัส BMI");
        const { error } = await sb.from("nurse_bmi_records").delete().eq("id", recordId);
        if (error) throw error;
        return respond({ success: true, message: "ลบข้อมูล BMI เรียบร้อยแล้ว" });
      }

      case "getBmiDashboardStats": {
        const { data, error } = await sb.from("nurse_bmi_records").select("nutrition_status");
        if (error) throw error;
        const rows = data || [];
        const statusCounts: Record<string, number> = {
          "ผอม": 0,
          "สมส่วน": 0,
          "ท้วม": 0,
          "เริ่มอ้วน": 0,
          "อ้วนมาก": 0,
        };
        for (const r of rows) {
          const st = String(r.nutrition_status || "");
          if (st.includes("ผอม")) statusCounts["ผอม"]++;
          else if (st.includes("สมส่วน")) statusCounts["สมส่วน"]++;
          else if (st.includes("ท้วม")) statusCounts["ท้วม"]++;
          else if (st.includes("เริ่มอ้วน")) statusCounts["เริ่มอ้วน"]++;
          else if (st.includes("อ้วน")) statusCounts["อ้วนมาก"]++;
        }
        const total = rows.length || 1;
        const pct = (n: number) => Math.round((n / total) * 100);
        return respond({
          success: true,
          data: {
            total: rows.length,
            totalMeasured: rows.length,
            statusCounts,
            statusPercentages: {
              normal: pct(statusCounts["สมส่วน"]),
              thin: pct(statusCounts["ผอม"]),
              plump: pct(statusCounts["ท้วม"]),
              obese1: pct(statusCounts["เริ่มอ้วน"]),
              obese2: pct(statusCounts["อ้วนมาก"]),
            },
          },
        });
      }

      case "lookupStudentBmiProfile": {
        const sid = normalizeStudentId(payload.studentId || "");
        const { data } = await sb
          .from("students")
          .select("student_id, prefix, first_name, last_name, room, gender")
          .eq("student_id", sid)
          .maybeSingle();
        return respond({
          success: true,
          data: data
            ? {
                studentId: normalizeStudentId(data.student_id),
                fullName: `${data.prefix || ""}${data.first_name || ""} ${data.last_name || ""}`.trim(),
                gradeRoom: data.room || "",
                gender: data.gender || "ชาย",
              }
            : null,
        });
      }

      case "saveStudentHealthRecord": {
        const recId = String(payload.recordId || payload.id || `SH-${Date.now()}`);
        const sid = normalizeStudentId(payload.studentId || "");
        const row = {
          id: recId,
          student_id: sid,
          student_name: String(payload.fullName || ""),
          room: String(payload.gradeRoom || ""),
          record_json: { ...payload, recordId: recId, studentId: sid },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("nurse_student_health").upsert(row, { onConflict: "id" });
        if (error) throw error;
        return respond({ success: true, recordId: recId, data: row.record_json });
      }

      case "getStudentHealthRecords": {
        const page = parseInt(String(payload.page || "1"), 10) || 1;
        const pageSize = parseInt(String(payload.pageSize || "100"), 10) || 100;
        const query = String(payload.query || "").trim().toLowerCase();
        const { data, error } = await sb
          .from("nurse_student_health")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(500);
        if (error) throw error;
        let records = (data || []).map((r, idx) => {
          const j = (r.record_json || {}) as Record<string, unknown>;
          return {
            rowIndex: idx + 1,
            recordId: r.id,
            timestamp: String(j.timestamp ?? j.Timestamp ?? (r.updated_at || "").slice(0, 10)),
            studentId: normalizeStudentId(j.studentId ?? j.Student_ID ?? r.student_id),
            fullName: String(j.fullName ?? j.Full_Name ?? r.student_name ?? ""),
            nickname: String(j.nickname ?? j.Nickname ?? ""),
            gender: String(j.gender ?? j.Gender ?? ""),
            birthDate: String(j.birthDate ?? j.Birth_Date ?? ""),
            race: String(j.race ?? j.Race ?? "ไทย"),
            nationality: String(j.nationality ?? j.Nationality ?? "ไทย"),
            gradeRoom: String(j.gradeRoom ?? j.Grade_Room ?? r.room ?? ""),
            chronicDisease: String(j.chronicDisease ?? j.Chronic_Disease ?? "-"),
            drugAllergy: String(j.drugAllergy ?? j.Drug_Allergy ?? "-"),
            foodChemicalAllergy: String(j.foodChemicalAllergy ?? j.Food_Chemical_Allergy ?? "-"),
            dailyMedication: String(j.dailyMedication ?? j.Daily_Medication ?? "-"),
            emergencyMedication: String(j.emergencyMedication ?? j.Emergency_Medication ?? "-"),
            emergencyHospital: String(j.emergencyHospital ?? j.Emergency_Hospital ?? "-"),
            accidentInsurance: String(j.accidentInsurance ?? j.Accident_Insurance ?? "-"),
            insuranceHospital: String(j.insuranceHospital ?? j.Insurance_Hospital ?? "-"),
            medicalExpenseConsent: String(j.medicalExpenseConsent ?? j.Medical_Expense_Consent ?? "-"),
          };
        });
        if (query) {
          records = records.filter((x) =>
            `${x.studentId} ${x.fullName} ${x.nickname} ${x.gradeRoom} ${x.chronicDisease} ${x.drugAllergy}`.toLowerCase().includes(query),
          );
        }
        const totalRecords = records.length;
        return respond({
          success: true,
          data: {
            records: records.slice((page - 1) * pageSize, page * pageSize),
            pagination: { page, pageSize, totalRecords, totalPages: Math.max(1, Math.ceil(totalRecords / pageSize)) },
          },
        });
      }

      case "deleteStudentHealthRecord": {
        const recId = String(payload.recordId || payload.id || "");
        const { error } = await sb.from("nurse_student_health").delete().eq("id", recId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "savePersonnelHealthRecord": {
        const recId = String(payload.recordId || payload.id || `PH-${Date.now()}`);
        const row = {
          id: recId,
          staff_id: String(payload.staffId || payload.personnelId || ""),
          staff_name: String(payload.fullName || ""),
          record_json: { ...payload, recordId: recId },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("nurse_personnel_health").upsert(row, { onConflict: "id" });
        if (error) throw error;
        return respond({ success: true, recordId: recId, data: row.record_json });
      }

      case "getPersonnelHealthRecords": {
        const page = parseInt(String(payload.page || "1"), 10) || 1;
        const pageSize = parseInt(String(payload.pageSize || "20"), 10) || 20;
        const query = String(payload.query || "").trim().toLowerCase();
        const deptFilter = String(payload.department || "ALL").trim();
        const { data, error } = await sb
          .from("nurse_personnel_health")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(500);
        if (error) throw error;
        let records = (data || []).map((r, idx) => {
          const j = (r.record_json || {}) as Record<string, unknown>;
          return {
            rowIndex: idx + 1,
            recordId: r.id,
            timestamp: String(j.timestamp ?? j.Timestamp ?? (r.updated_at || "").slice(0, 10)),
            personnelId: String(j.personnelId ?? j.staffId ?? j.Personnel_ID ?? r.staff_id ?? ""),
            title: String(j.title ?? j.Title ?? ""),
            fullName: String(j.fullName ?? j.Full_Name ?? r.staff_name ?? ""),
            position: String(j.position ?? j.Position ?? ""),
            department: String(j.department ?? j.Department ?? ""),
            gender: String(j.gender ?? j.Gender ?? ""),
            birthDate: String(j.birthDate ?? j.Birth_Date ?? ""),
            age: String(j.age ?? j.Age ?? ""),
            bloodType: String(j.bloodType ?? j.Blood_Type ?? ""),
            phone: String(j.phone ?? j.Phone ?? ""),
            chronicDisease: String(j.chronicDisease ?? j.Chronic_Disease ?? "-"),
            drugAllergy: String(j.drugAllergy ?? j.Drug_Allergy ?? "-"),
            foodChemicalAllergy: String(j.foodChemicalAllergy ?? j.Food_Chemical_Allergy ?? "-"),
            dailyMedication: String(j.dailyMedication ?? j.Daily_Medication ?? "-"),
            recorder: String(j.recorder ?? j.Recorder ?? ""),
          };
        });
        const departments = Array.from(new Set(records.map((x) => x.department).filter(Boolean))).sort();
        if (deptFilter && deptFilter !== "ALL") {
          records = records.filter((x) => x.department === deptFilter);
        }
        if (query) {
          records = records.filter((x) =>
            `${x.personnelId} ${x.fullName} ${x.position} ${x.department}`.toLowerCase().includes(query),
          );
        }
        const totalRecords = records.length;
        return respond({
          success: true,
          data: {
            records: records.slice((page - 1) * pageSize, page * pageSize),
            departments,
            pagination: { page, pageSize, totalRecords, totalPages: Math.max(1, Math.ceil(totalRecords / pageSize)) },
          },
        });
      }

      case "deletePersonnelHealthRecord": {
        const recId = String(payload.recordId || payload.id || "");
        const { error } = await sb.from("nurse_personnel_health").delete().eq("id", recId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "saveStudentReportAdvice": {
        const sid = normalizeStudentId(payload.studentId || "");
        const advice = String(payload.advice || "");
        const { error } = await sb
          .from("nurse_student_advice")
          .upsert({ student_id: sid, advice, updated_at: new Date().toISOString() }, { onConflict: "student_id" });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getStudentComprehensiveReportData": {
        const sid = normalizeStudentId(payload.studentId || "");
        const [{ data: stu }, { data: visits }, { data: bmi }, { data: advice }] = await Promise.all([
          sb.from("students").select("*").eq("student_id", sid).maybeSingle(),
          sb.from("nurse_infirmary_visits").select("*").eq("student_id", sid).order("visit_date", { ascending: false }),
          sb.from("nurse_bmi_records").select("*").eq("student_id", sid).order("measure_date", { ascending: false }),
          sb.from("nurse_student_advice").select("advice").eq("student_id", sid).maybeSingle(),
        ]);
        const pj = (stu?.parent_json || {}) as Record<string, unknown>;
        const studentObj = stu ? {
          studentId: normalizeStudentId(stu.student_id),
          title: String(stu.prefix || ""),
          fullName: `${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
          gradeRoom: String(stu.room || ""),
          number: String(stu.seat_no || ""),
          gender: String(stu.gender || ""),
          address: String(pj.address || "-"),
        } : null;
        const normBmi = (bmi || []).map((b) => ({
          weightKg: b.weight_kg,
          heightCm: b.height_cm,
          bmiValue: b.bmi,
          bmiStatus: b.nutrition_status,
          timestamp: b.measure_date,
          recordMonth: b.measure_date,
        }));
        const normVisits = (visits || []).map((v) => ({
          visitId: v.id,
          timestamp: v.visit_time && v.visit_time.length > 10 ? v.visit_time : `${v.visit_date} ${v.visit_time || ""}`.trim(),
          symptoms: v.symptoms,
          treatment: v.treatment,
          status: v.disposition,
          recorder: v.staff_name,
        }));
        return respond({
          success: true,
          data: {
            student: studentObj,
            bmi: { latest: normBmi[0] || null, history: normBmi },
            visits: normVisits,
            parentAdvice: advice?.advice || "",
          },
        });
      }

      case "getClassroomComprehensiveReportData": {
        const room = String(payload.gradeRoom || payload.room || "").trim();
        const [{ data: students }, { data: bmi }, { data: visits }, { data: advices }] = await Promise.all([
          sb.from("students").select("*").eq("room", room).order("seat_no"),
          sb.from("nurse_bmi_records").select("*").eq("room", room).order("measure_date", { ascending: false }),
          sb.from("nurse_infirmary_visits").select("student_id").eq("room", room),
          sb.from("nurse_student_advice").select("student_id, advice"),
        ]);
        const latestBmiBySid: Record<string, Record<string, unknown>> = {};
        for (const b of bmi || []) {
          const s = normalizeStudentId(b.student_id);
          if (!latestBmiBySid[s]) latestBmiBySid[s] = b;
        }
        const visitCountBySid: Record<string, number> = {};
        for (const v of visits || []) {
          const s = normalizeStudentId(v.student_id);
          visitCountBySid[s] = (visitCountBySid[s] || 0) + 1;
        }
        const adviceBySid: Record<string, string> = {};
        for (const a of advices || []) {
          adviceBySid[normalizeStudentId(a.student_id)] = String(a.advice || "");
        }
        const rows = (students || []).map((st, i) => {
          const sid = normalizeStudentId(st.student_id);
          const b = latestBmiBySid[sid] || {};
          return {
            no: st.seat_no || i + 1,
            studentId: sid,
            fullName: `${st.prefix || ""}${st.first_name || ""} ${st.last_name || ""}`.trim(),
            weightKg: b.weight_kg ?? "-",
            heightCm: b.height_cm ?? "-",
            bmiValue: b.bmi ?? "-",
            bmiStatus: String(b.nutrition_status || "ยังไม่ได้บันทึก"),
            visitCount: visitCountBySid[sid] || 0,
            parentAdvice: adviceBySid[sid] || "-",
          };
        });
        return respond({
          success: true,
          data: { room, students: rows },
        });
      }

      case "getSheetHealthStatus":
        return respond({
          success: true,
          data: { status: "healthy", activeShard: "SUPABASE_CENTRAL", engine: "PostgreSQL" },
        });

      case "getInitialData": {
        const [{ data: meds }, { data: visits }, { data: bmi }] = await Promise.all([
          sb.from("nurse_medicines").select("*").order("id"),
          sb.from("nurse_infirmary_visits").select("*").order("created_at", { ascending: false }).limit(10),
          sb.from("nurse_bmi_records").select("nutrition_status"),
        ]);
        const today = new Date().toISOString().slice(0, 10);
        const medicineCatalog = (meds || []).map((m) => ({
          medId: m.id,
          name: m.name,
          category: m.category,
          stockQty: m.stock,
          unit: m.unit,
          minThreshold: m.min_stock,
          isLowStock: m.stock <= m.min_stock,
        }));
        const recentVisits = (visits || []).map((r) => ({
          visitId: r.id,
          timestamp: r.visit_time || r.visit_date,
          personType: r.patient_type,
          codeId: r.student_id,
          fullName: r.patient_name,
          classOrDept: r.room,
          symptoms: r.symptoms,
          treatment: r.treatment,
          status: r.disposition,
          recorder: r.staff_name,
        }));
        const statusCounts: Record<string, number> = {};
        for (const r of bmi || []) {
          const st = String(r.nutrition_status || "ไม่ระบุ");
          statusCounts[st] = (statusCounts[st] || 0) + 1;
        }
        return respond({
          success: true,
          data: {
            schoolName: "โรงเรียนสีตบุตรบำรุง",
            logoUrl: "https://i.postimg.cc/GhZgMM3p/tra-rr.png",
            medicineCatalog,
            sheetHealth: { status: "healthy", activeShard: "SUPABASE_CENTRAL" },
            recentVisits,
            infirmaryDashboard: {
              totalVisits: recentVisits.length,
              todayVisits: (visits || []).filter((v) => String(v.visit_date) === today).length,
            },
            bmiDashboard: { total: (bmi || []).length, statusCounts },
          },
        });
      }

      case "generatePdfReport": {
        const { data: visits } = await sb.from("nurse_infirmary_visits").select("*").order("visit_date", { ascending: false }).limit(200);
        const rowsHtml = (visits || []).map((v, i) => `<tr><td>${i + 1}</td><td>${v.visit_date}</td><td>${v.patient_name}</td><td>${v.room}</td><td>${v.symptoms}</td><td>${v.disposition}</td></tr>`).join("");
        const html = `<div class="official-doc" style="font-family:'TH Sarabun New',sans-serif;padding:12mm;"><h2>รายงานการให้บริการห้องพยาบาล โรงเรียนสีตบุตรบำรุง</h2><table border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;"><thead><tr><th>ที่</th><th>วันที่</th><th>ชื่อ-สกุล</th><th>ห้อง/ฝ่าย</th><th>อาการ</th><th>การดำเนินการ</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
        return respond({ success: true, data: { html, count: (visits || []).length } });
      }

      case "createParentGoogleForm":
      case "getParentGoogleFormInfo":
      case "syncParentFormResponses":
      case "createPersonnelHealthGoogleForm":
      case "getPersonnelHealthGoogleFormInfo":
      case "syncPersonnelFormResponses":
      case "cleanGoogleFormsExampleNames":
      case "recalculateBmiRecordsSheet":
      case "importBmi69Term1Batch":
      case "startBatchImport":
      case "getBatchJobStatus":
        return respond({
          success: true,
          data: {},
          message: "ระบบบันทึกข้อมูลลงฐานข้อมูลกลาง Supabase โดยตรงแล้ว",
        });

      default:
        return json({ ok: false, error: `Unknown nurse action: ${subAction}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
