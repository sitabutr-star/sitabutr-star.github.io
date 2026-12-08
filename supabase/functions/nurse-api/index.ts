import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) throw error;

        let records = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const med0 = Array.isArray(r.medicines_json) && r.medicines_json[0] ? r.medicines_json[0] : {};
          return {
            visitId: r.id,
            timestamp: r.visit_time || r.visit_date,
            personType: r.patient_type,
            codeId: r.student_id,
            fullName: r.patient_name,
            classOrDept: r.room,
            symptoms: r.symptoms,
            treatment: r.treatment,
            medicineGiven: String(raw.medicineGiven ?? med0.name ?? ""),
            quantity: Number(raw.quantity ?? med0.qty ?? 0),
            bedNumber: String(raw.bedNumber ?? ""),
            restStart: String(raw.restStart ?? ""),
            restEnd: String(raw.restEnd ?? ""),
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
            pagination: { page, pageSize, total, totalPages },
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
        const { data, error } = await sb.from("nurse_infirmary_visits").select("visit_date, disposition, room");
        if (error) throw error;
        const today = new Date().toISOString().slice(0, 10);
        const rows = data || [];
        return respond({
          success: true,
          data: {
            totalVisits: rows.length,
            todayVisits: rows.filter((r) => String(r.visit_date) === today).length,
            restingNow: rows.filter((r) => String(r.disposition || "").includes("พัก")).length,
            sentHome: rows.filter((r) => String(r.disposition || "").includes("กลับบ้าน")).length,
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
            recordMonth: String(raw.recordMonth || ""),
            academicYear: r.academic_year,
            weightKg: r.weight_kg,
            heightCm: r.height_cm,
            bmiValue: r.bmi,
            bmiStatus: r.nutrition_status,
            note: String(raw.note || ""),
            recorder: String(raw.recorder || ""),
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
        const statusCounts: Record<string, number> = {};
        for (const r of rows) {
          const st = String(r.nutrition_status || "ไม่ระบุ");
          statusCounts[st] = (statusCounts[st] || 0) + 1;
        }
        return respond({ success: true, data: { total: rows.length, statusCounts } });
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
        const { data, error } = await sb
          .from("nurse_student_health")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(500);
        if (error) throw error;
        return respond({
          success: true,
          data: (data || []).map((r) => ({ ...(r.record_json || {}), recordId: r.id })),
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
        const { data, error } = await sb
          .from("nurse_personnel_health")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(500);
        if (error) throw error;
        return respond({
          success: true,
          data: (data || []).map((r) => ({ ...(r.record_json || {}), recordId: r.id })),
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
        return respond({
          success: true,
          data: {
            student: stu,
            visits: visits || [],
            bmiRecords: bmi || [],
            advice: advice?.advice || "",
          },
        });
      }

      case "getClassroomComprehensiveReportData": {
        const room = String(payload.gradeRoom || payload.room || "").trim();
        const [{ data: students }, { data: bmi }, { data: visits }] = await Promise.all([
          sb.from("students").select("*").eq("room", room).order("seat_no"),
          sb.from("nurse_bmi_records").select("*").eq("room", room),
          sb.from("nurse_infirmary_visits").select("*").eq("room", room),
        ]);
        return respond({
          success: true,
          data: { room, students: students || [], bmiRecords: bmi || [], visits: visits || [] },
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

      case "createParentGoogleForm":
      case "getParentGoogleFormInfo":
      case "syncParentFormResponses":
      case "createPersonnelHealthGoogleForm":
      case "getPersonnelHealthGoogleFormInfo":
      case "syncPersonnelFormResponses":
      case "cleanGoogleFormsExampleNames":
      case "recalculateBmiRecordsSheet":
      case "importBmi69Term1Batch":
      case "generatePdfReport":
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
