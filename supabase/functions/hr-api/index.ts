import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

function mapTeacherRow(t: Record<string, unknown>, idx: number) {
  const ex = (t.extra_json || {}) as Record<string, unknown>;
  const sid = String(t.teacher_id || "").trim();
  const fn = String(t.first_name || "").trim();
  const ln = String(t.last_name || "").trim();
  const prefix = String(t.prefix || "").trim();
  const fullName = `${prefix}${fn} ${ln}`.trim();
  return {
    rowIndex: idx + 2,
    staffId: sid,
    department: String(t.staff_type || ex.department || "ครูและบุคลากรทางการศึกษา"),
    position: String(t.position || ex.position || "ครูผู้สอน"),
    positionCode: String(ex.positionCode || ""),
    prefix,
    firstName: fn,
    lastName: ln,
    fullName,
    firstNameEn: String(t.english_name || ex.firstNameEn || ""),
    lastNameEn: String(ex.lastNameEn || ""),
    citizenId: String(t.national_id || ex.citizenId || ""),
    passportNo: String(ex.passportNo || ""),
    passportCountry: String(ex.passportCountry || ""),
    licenseNo: String(ex.licenseNo || ""),
    licenseIssueDate: String(ex.licenseIssueDate || ""),
    licenseExpireDate: String(ex.licenseExpireDate || ""),
    ssoNo: String(ex.ssoNo || ""),
    bankAccount: String(ex.bankAccount || ""),
    birthDate: String(ex.birthDate || ""),
    bloodGroup: String(ex.bloodGroup || ""),
    nationality: String(ex.nationality || "ไทย"),
    race: String(ex.race || "ไทย"),
    religion: String(ex.religion || "พุทธ"),
    maritalStatus: String(ex.maritalStatus || ""),
    age: String(ex.age || ""),
    education: String(ex.education || ""),
    subjectGroup: String(ex.subjectGroup || ""),
    status: String(ex.status || "ปฏิบัติงาน"),
    startDate: String(ex.startDate || ""),
    retireDate: String(ex.retireDate || ""),
    phone: String(t.phone || ""),
    email: String(t.email || ""),
    address: String(ex.address || ""),
    photoUrl: String(ex.photoUrl || ""),
  };
}

function mapAppRow(a: Record<string, unknown>, idx: number) {
  const raw = (a.raw_json || {}) as Record<string, unknown>;
  const fn = String(raw.firstName || "").trim();
  const ln = String(raw.lastName || "").trim();
  const prefix = String(raw.prefix || "").trim();
  const fullName = String(a.applicant_name || `${prefix}${fn} ${ln}`).trim();
  return {
    rowIndex: idx + 1,
    staffId: String(a.id || ""),
    isApplicant: true,
    department: String(raw.department || "ผู้สมัครงานรอพิจารณา"),
    position: String(a.position_applied || raw.position || "ผู้สมัครงาน"),
    positionCode: String(raw.positionCode || ""),
    prefix,
    firstName: fn || fullName,
    lastName: ln,
    fullName,
    firstNameEn: String(raw.firstNameEn || ""),
    lastNameEn: String(raw.lastNameEn || ""),
    citizenId: String(raw.citizenId || ""),
    passportNo: String(raw.passportNo || ""),
    passportCountry: String(raw.passportCountry || ""),
    licenseNo: String(raw.licenseNo || ""),
    licenseIssueDate: String(raw.licenseIssueDate || ""),
    licenseExpireDate: String(raw.licenseExpireDate || ""),
    ssoNo: String(raw.ssoNo || ""),
    bankAccount: String(raw.bankAccount || ""),
    birthDate: String(raw.birthDate || ""),
    bloodGroup: String(raw.bloodGroup || ""),
    nationality: String(raw.nationality || "ไทย"),
    race: String(raw.race || "ไทย"),
    religion: String(raw.religion || "พุทธ"),
    maritalStatus: String(raw.maritalStatus || ""),
    age: String(raw.age || ""),
    education: String(raw.education || ""),
    subjectGroup: String(raw.subjectGroup || ""),
    status: String(a.status || "รอพิจารณา"),
    startDate: String(raw.startDate || ""),
    retireDate: String(raw.retireDate || ""),
    phone: String(a.phone || raw.phone || ""),
    email: String(a.email || raw.email || ""),
    address: String(raw.address || ""),
    photoUrl: String(raw.photoUrl || ""),
  };
}

function staffIdPrefixFor(department: string): { prefix: string; width: number } {
  const d = String(department || "").trim();
  if (d === "Oriental Culture Academy") return { prefix: "OCA", width: 5 };
  if (d === "ชมรมนักร้องส่งเสริมศิลปิน") return { prefix: "K", width: 5 };
  if (d.startsWith("มูลนิธิไทย-จีน")) return { prefix: "FD", width: 3 };
  return { prefix: "SB", width: 3 };
}

async function generateNextStaffId(sb: ReturnType<typeof getSupabase>, department = ""): Promise<string> {
  const { prefix, width } = staffIdPrefixFor(department);
  const { data } = await sb.from("teachers").select("teacher_id");
  const existing = new Set((data || []).map((r) => String(r.teacher_id || "").trim().toUpperCase()));
  const re = new RegExp(`^${prefix}(\\d+)$`);
  let maxNum = 0;
  for (const id of existing) {
    const m = id.match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      // ignore out-of-range legacy outliers (e.g. SB1111) so new codes stay compact
      if (n > maxNum && String(m[1]).length <= width) maxNum = n;
    }
  }
  let next = maxNum + 1;
  while (existing.has(`${prefix}${String(next).padStart(width, "0")}`)) next++;
  return `${prefix}${String(next).padStart(width, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();
    const respond = (result: unknown) => json({ ok: true, result });

    switch (action) {
      case "verifyLogin": {
        const username = String(args[0] || "").trim();
        const password = String(args[1] || "").trim();
        if (!username || !password) {
          return respond({ success: false, message: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" });
        }
        const { data: adm } = await sb
          .from("admins")
          .select("*")
          .ilike("username", username)
          .maybeSingle();
        if (adm && String(adm.password_hash || "") === password) {
          return respond({
            success: true,
            message: `ยืนยันตัวตนสำเร็จ ยินดีต้อนรับ ${adm.display_name || adm.username}`,
            user: {
              username: adm.username,
              fullName: adm.display_name || adm.username,
              role: "Administrator",
              department: "ฝ่ายบริหารงานบุคคล",
            },
            token: `TOKEN-${Date.now()}`,
          });
        }
        return respond({ success: false, message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
      }

      case "getInitialDashboardData": {
        const [{ data, error }, { data: appsData }] = await Promise.all([
          sb.from("teachers").select("*").order("seq_no"),
          sb.from("hr_job_applications").select("*").order("created_at", { ascending: false }),
        ]);
        if (error) throw error;
        const rows = (data || []).map((t, i) => mapTeacherRow(t, i));
        const appRows = (appsData || []).map((a, i) => mapAppRow(a, i));
        const depts = Array.from(new Set(rows.map((r) => r.department).filter(Boolean)));
        const positions = Array.from(new Set(rows.map((r) => r.position).filter(Boolean)));
        const positionCounts: Record<string, number> = {};
        const groupCounts: Record<string, number> = { __ALL__: rows.length, __EMPTY__: 0, __APPLICANTS__: appRows.length };
        let totalApplicants = appRows.length;
        let activeStaffCount = 0;
        for (const r of rows) {
          const rawType = String((data || [])[r.rowIndex - 2]?.staff_type ?? "").trim();
          if (!rawType) groupCounts.__EMPTY__++;
          else groupCounts[rawType] = (groupCounts[rawType] || 0) + 1;
          if (r.status.includes("ผู้สมัคร") || r.status.includes("รอการ")) totalApplicants++;
          else activeStaffCount++;
          positionCounts[r.position] = (positionCounts[r.position] || 0) + 1;
        }
        return respond({
          success: true,
          schoolName: "โรงเรียนสีตบุตรบำรุง",
          schoolSubtitle: "ฝ่ายบริหารงานบุคคล",
          schoolLogo: "https://i.postimg.cc/GhZgMM3p/tra-rr.png",
          departments: depts,
          positions,
          groupCounts,
          stats: {
            totalStaff: rows.length,
            activeStaffCount,
            allRowsCount: rows.length,
            totalApplicants,
            positionCounts,
          },
        });
      }

      case "getStaffPaged": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const page = Math.max(1, parseInt(String(p.page || "1"), 10) || 1);
        const pageSize = Math.max(1, Math.min(10000, parseInt(String(p.pageSize || "10"), 10) || 10));
        const search = String(p.search || "").trim().toLowerCase();
        const department = String(p.department || "").trim();
        const statusFilter = String(p.status || "").trim();

        const [{ data, error }, { data: appsData }] = await Promise.all([
          sb.from("teachers").select("*").order("seq_no"),
          sb.from("hr_job_applications").select("*").order("created_at", { ascending: false }),
        ]);
        if (error) throw error;
        const rawList = data || [];
        const all = rawList.map((t, i) => ({ ...mapTeacherRow(t, i), _rawStaffType: String(t.staff_type ?? "").trim() }));
        const appRows = (appsData || []).map((a, i) => ({ ...mapAppRow(a, i), _rawStaffType: "__APPLICANTS__" }));

        const groupCounts: Record<string, number> = { __ALL__: all.length, __EMPTY__: 0, __APPLICANTS__: appRows.length };
        for (const r of all) {
          if (!r._rawStaffType) groupCounts.__EMPTY__++;
          else groupCounts[r._rawStaffType] = (groupCounts[r._rawStaffType] || 0) + 1;
        }
        const departments = Array.from(new Set(all.map((r) => r._rawStaffType).filter(Boolean)));
        const statuses = Array.from(new Set(all.map((r) => r.status).filter(Boolean)));

        let filtered: any[] = [];
        if (department === "__APPLICANTS__" || statusFilter === "ผู้สมัครงาน") {
          filtered = appRows;
        } else if (department === "__EMPTY__") {
          filtered = all.filter((r) => !r._rawStaffType);
        } else {
          filtered = all;
          if (department) filtered = filtered.filter((r) => r._rawStaffType === department || r.department === department);
          if (statusFilter) {
            if (statusFilter === "ครู") {
              filtered = filtered.filter((r) => !r.status.includes("ผู้สมัคร") && !r.status.includes("รอการ"));
            } else {
              filtered = filtered.filter((r) => r.status === statusFilter);
            }
          }
        }
        if (search) {
          filtered = filtered.filter((r) =>
            `${r.staffId} ${r.fullName} ${r.position} ${r.phone} ${r.citizenId} ${r.address}`.toLowerCase().includes(search),
          );
        }

        const totalCount = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
        return respond({
          success: true,
          data: filtered.slice((page - 1) * pageSize, page * pageSize),
          totalCount,
          totalPages,
          currentPage: page,
          departments,
          statuses,
          groupCounts,
        });
      }

      case "getAllStaffExportData": {
        const { data, error } = await sb.from("teachers").select("*").order("seq_no");
        if (error) throw error;
        return respond({
          success: true,
          data: (data || []).map((t, i) => mapTeacherRow(t, i)),
        });
      }

      case "saveStaffBatch": {
        const item = (args[0] || {}) as Record<string, unknown>;
        const rawSid = String(item.staffId || "").trim();
        const sid = rawSid || (await generateNextStaffId(sb, String(item.department || "")));
        if (sid.startsWith("APP-")) {
          const { error } = await sb
            .from("hr_job_applications")
            .update({
              applicant_name: String(item.fullName || `${item.prefix || ""}${item.firstName || ""} ${item.lastName || ""}`.trim()),
              position_applied: String(item.position || ""),
              phone: String(item.phone || ""),
              email: String(item.email || ""),
              status: String(item.status || "รอพิจารณา"),
              raw_json: item,
            })
            .eq("id", sid);
          if (error) throw error;
          return respond({ success: true, staffId: sid, message: "อัปเดตข้อมูลผู้สมัครงานเรียบร้อยแล้ว" });
        }
        const phoneStr = String(item.phone || "").trim();
        const deptStr = item.department !== undefined ? String(item.department).trim() : "ครูและบุคลากรทางการศึกษา";
        const { error } = await sb.from("teachers").upsert(
          {
            teacher_id: sid,
            prefix: String(item.prefix || ""),
            first_name: String(item.firstName || ""),
            last_name: String(item.lastName || ""),
            phone: phoneStr,
            staff_type: deptStr,
            position: String(item.position || "ครูผู้สอน"),
            email: String(item.email || ""),
            national_id: String(item.citizenId || ""),
            extra_json: { ...item, staffId: sid, department: deptStr, phone: phoneStr },
            updated_at: new Date().toISOString(),
          },
          { onConflict: "teacher_id" },
        );
        if (error) throw error;
        return respond({ success: true, staffId: sid, message: `บันทึกข้อมูลบุคลากร (${sid}) เรียบร้อยแล้ว` });
      }

      case "deleteStaffRecord": {
        const sid = String(args[0] || "").trim();
        if (!sid) return respond({ success: false, message: "กรุณาระบุรหัสบุคลากร" });
        if (sid.toUpperCase() === "SB020" || sid.toLowerCase() === "admin") {
          return respond({ success: false, message: "ไม่สามารถลบบัญชีผู้ดูแลระบบหลัก (SB020 / admin) ได้" });
        }
        if (sid.startsWith("APP-")) {
          const { error } = await sb.from("hr_job_applications").delete().eq("id", sid);
          if (error) throw error;
          return respond({ success: true, staffId: sid, message: "ลบใบสมัครงานเรียบร้อยแล้ว" });
        }
        const { error } = await sb.from("teachers").delete().eq("teacher_id", sid);
        if (error) throw error;
        return respond({ success: true, staffId: sid, message: `ลบข้อมูลบุคลากร ${sid} เรียบร้อยแล้ว` });
      }

      case "approveJobApplication": {
        const appId = String(args[0] || "").trim();
        const assignedDept = String(args[1] || "").trim();
        const customStaffId = String(args[2] || "").trim();
        if (!appId) return respond({ success: false, message: "ไม่พบรหัสใบสมัครงาน" });
        const { data: appRow, error: fetchErr } = await sb
          .from("hr_job_applications")
          .select("*")
          .eq("id", appId)
          .maybeSingle();
        if (fetchErr) throw fetchErr;
        if (!appRow) return respond({ success: false, message: "ไม่พบข้อมูลใบสมัครงานในระบบ" });
        const raw = (appRow.raw_json || {}) as Record<string, unknown>;
        const newSid = customStaffId || (await generateNextStaffId(sb, assignedDept || String(raw.department || "")));
        const deptFinal = assignedDept || String(raw.department || "ครูและบุคลากรทางการศึกษา").trim();
        const firstName = String(raw.firstName || appRow.applicant_name || "").trim();
        const lastName = String(raw.lastName || "").trim();
        const { error: insErr } = await sb.from("teachers").upsert(
          {
            teacher_id: newSid,
            prefix: String(raw.prefix || ""),
            first_name: firstName,
            last_name: lastName,
            phone: String(appRow.phone || raw.phone || ""),
            staff_type: deptFinal,
            position: String(appRow.position_applied || raw.position || "ครูผู้สอน"),
            email: String(appRow.email || raw.email || ""),
            national_id: String(raw.citizenId || ""),
            extra_json: { ...raw, staffId: newSid, department: deptFinal, status: "ปฏิบัติงาน" },
            updated_at: new Date().toISOString(),
          },
          { onConflict: "teacher_id" },
        );
        if (insErr) throw insErr;
        await sb.from("hr_job_applications").delete().eq("id", appId);
        await sb.from("activity_logs").insert({
          role: "HR",
          user_id: newSid,
          user_name: `${firstName} ${lastName}`.trim(),
          action: "approveJobApplication",
          detail: `อนุมัติใบสมัคร ${appId} -> รหัสบุคลากร ${newSid} (${deptFinal})`,
        });
        return respond({ success: true, staffId: newSid, message: `อนุมัติรับเข้าเป็นบุคลากรเรียบร้อย (${newSid})` });
      }

      case "getStaffDocuments": {
        const sid = String(args[0] || "").trim();
        const { data } = await sb.from("hr_staff_documents").select("*").eq("staff_id", sid);
        return respond({ success: true, documents: data || [] });
      }

      case "getStaffPhotoAndDocuments": {
        const sid = String(args[0] || "").trim();
        const [{ data: t }, { data: docs }] = await Promise.all([
          sb.from("teachers").select("extra_json").eq("teacher_id", sid).maybeSingle(),
          sb.from("hr_staff_documents").select("*").eq("staff_id", sid),
        ]);
        const ex = (t?.extra_json || {}) as Record<string, unknown>;
        return respond({
          success: true,
          photoUrl: String(ex.photoUrl || ""),
          documents: docs || [],
        });
      }

      case "submitJobApplication": {
        const appData = (args[0] || {}) as Record<string, unknown>;
        const id = `APP-${Date.now()}`;
        const { error } = await sb.from("hr_job_applications").insert({
          id,
          applicant_name: String(appData.fullName || appData.applicantName || `${appData.firstName || ""} ${appData.lastName || ""}`.trim()),
          position_applied: String(appData.position || appData.positionApplied || ""),
          phone: String(appData.phone || ""),
          email: String(appData.email || ""),
          raw_json: appData,
        });
        if (error) throw error;
        return respond({ success: true, id, message: "ส่งใบสมัครงานเรียบร้อยแล้ว" });
      }

      case "logClientActivity": {
        await sb.from("activity_logs").insert({
          role: "HR",
          user_id: String(args[2] || "hr"),
          user_name: String(args[2] || "ฝ่ายบุคลากร"),
          action: String(args[1] || "activity"),
          detail: String(args[4] || ""),
        });
        return respond({ success: true });
      }

      default:
        return json({ ok: false, error: `Unknown hr action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
