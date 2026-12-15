/**
     * Frontend Application Logic
     * Zero Truncation Prevention & Slide-in Right Toast Engine
     * หลักสูตรการศึกษาปฐมวัย พุทธศักราช 2560 (อายุ 3 ปี)
     */
    (function () {
      'use strict';

      // โครงสร้างหลักสูตรการศึกษาปฐมวัย โรงเรียนสีตบุตรบำรุง พุทธศักราช 2560 (ฉบับปรับปรุง พุทธศักราช 2568)
      // 4 ด้าน 33 ตัวบ่งชี้ และความสามารถของผู้เรียน (ชั้นอนุบาล 1 - 3 / อายุ 3, 4, 5 ปี)
      var DESC_MAP = {
        // ด้านสุขภาวะทางกาย
        ind_1_1: {
          k1: '๑.๑) รับประทานอาหารที่มีประโยชน์ ดื่มน้ำสะอาด แปรงฟัน ล้างมือก่อนรับประทานอาหารและหลังการใช้ห้องน้ำ ห้องส้วม นอนพักผ่อนและออกกำลังกายเป็นเวลา',
          k2: '๑.๑) รับประทานอาหารที่มีประโยชน์ ดื่มน้ำสะอาด แปรงฟัน ล้างมือก่อนรับประทานอาหารและหลังการใช้ห้องน้ำ นอนพักผ่อนและออกกำลังกายเป็นเวลา',
          k3: '๑.๑) รับประทานอาหารที่หลากหลาย ที่มีประโยชน์ ดื่มน้ำสะอาด แปรงฟัน ล้างมือก่อนรับประทานอาหารและหลังจากใช้ห้องน้ำห้องส้วม นอนพักผ่อนและออกกำลังกายเป็นเวลา'
        },
        ind_1_2: {
          k1: '๒.๑) เล่น ทำกิจกรรมและใช้สิ่งของเครื่องใช้อย่างปลอดภัยและไม่ไปกับคนแปลกหน้า',
          k2: '๒.๑) เล่น ทำกิจกรรมและใช้สิ่งของเครื่องใช้อย่างปลอดภัยและไม่ไปกับคนแปลกหน้า',
          k3: '๒.๑) เล่น ทำกิจกรรม ใช้สิ่งของเครื่องใช้ ปฏิบัติต่อผู้อื่นอย่างปลอดภัย ไม่ไปกับคนแปลกหน้าและระมัดระวังความปลอดภัยจากบุคคล สิ่งแวดล้อมและคนแปลกหน้า'
        },
        ind_1_3: {
          k1: '๓.๑ กระโดดสองขาขึ้นลงอยู่กับที่ วิ่งแล้วหยุดโดยไม่เสียการทรงตัวและรับลูกบอลโดยใช้มือและลำตัวช่วย',
          k2: '๓.๑ กระโดดขาเดียวไปข้างหน้าอย่างต่อเนื่อง วิ่งหลบหลีกสิ่งกีดขวางและรับลูกบอลโดยใช้มือทั้งสองข้าง',
          k3: '๓.๑ ก้าวกระโดดไปข้างหน้าได้อย่างต่อเนื่องโดยไม่เสียการทรงตัว วิ่งหลบหลีกสิ่งกีดขวางคล่องแคล่ว และรับลูกบอลที่กระดอนขึ้นจากพื้น'
        },
        ind_1_4: {
          k1: '๔.๑ ใช้กรรไกรตัดกระดาษขาดจากกัน โดยใช้มือข้างเดียว และเขียนรูปวงกลมตามแบบ',
          k2: '๔.๑ ใช้กรรไกรตัดกระดาษตามแนวเส้นตรงได้และเขียนรูปสี่เหลี่ยมตามแบบมีมุมชัดเจน',
          k3: '๔.๑ ใช้กรรไกรตัดกระดาษตามแนวโค้งได้และเขียนรูปสามเหลี่ยมตามแบบมีมุมชัดเจน'
        },

        // ด้านอารมณ์ จิตใจและสังคม
        ind_2_1: {
          k1: '๑.๑) แสดงอารมณ์ ความรู้สึก ท่าทางและบอกความรู้สึกของตนเองเมื่อดีใจ โกรธ เสียใจ เหมาะสมกับบางสถานการณ์',
          k2: '๑.๑) แสดงอารมณ์ ความรู้สึก ท่าทาง บอกอารมณ์และความรู้สึกของตนเองตามสถานการณ์',
          k3: '๑.๑) แสดงอารมณ์ ความรู้สึก ท่าทางและวาจาและควบคุมอารมณ์และความรู้สึกของตนเองและผู้อื่นตามสถานการณ์'
        },
        ind_2_2: {
          k1: '๒.๑ ทำตามกิจวัตรประจำวันจนสำเร็จ',
          k2: '๒.๑ วางแผนการปฏิบัติกิจกรรมและทำสิ่งต่าง ๆ จนสำเร็จ',
          k3: '๒.๑ ตั้งเป้าหมาย วางแผนและมุ่งมั่นทำสิ่งต่าง ๆ จนสำเร็จ'
        },
        ind_2_3: {
          k1: '๓.๑) เล่นและร่วมกิจกรรมกับเพื่อนเป็นกลุ่ม ยิ้มหรือทักทายบุคคลที่คุ้นเคย',
          k2: '๓.๑) เล่นและทำงานร่วมกับเพื่อนเป็นกลุ่ม ยิ้มหรือทักทายบุคคลที่คุ้นเคย',
          k3: '๓.๑) เล่นและทำงานแบบร่วมมือกับผู้อื่นอย่างมีเป้าหมาย แก้ปัญหาเองอย่างประนีประนอม ยิ้ม ทักทายและพูดคุยกับบุคคลที่คุ้นเคยและผู้ใหญ่'
        },
        ind_2_4: {
          k1: '๔.๑ แสดงสีหน้าหรือท่าทางรับรู้ความรู้สึกของผู้อื่น บางสถานการณ์ และแสดงความยินดีเมื่อผู้อื่นมีความสุข',
          k2: '๔.๑ แสดงสีหน้าหรือท่าทาง แสดงความยินดีเมื่อผู้อื่นมีความสุขและช่วยเหลือปลอบโยนเมื่อผู้อื่นได้รับบาดเจ็บ',
          k3: '๔.๑ ใช้คำพูดหรือการกระทำ แสดงความยินดีเมื่อผู้อื่นมีความสุข เห็นใจเมื่อผู้อื่นเศร้าหรือเสียใจและช่วยเหลือ ปลอบโยนเมื่อผู้อื่นได้รับบาดเจ็บ'
        },
        ind_2_5: {
          k1: '๕.๑) ยอมรับการตัดสินใจของตนเอง',
          k2: '๕.๑) ยอมรับและรับผิดชอบในการตัดสินใจของตนเอง',
          k3: '๕.๑) ยอมรับและรับผิดชอบในการตัดสินใจของตนเองและกลุ่ม'
        },
        ind_2_6: {
          k1: '๖.๑) สนใจและมีความสุขและแสดงออกผ่านงานศิลปะ เสียงเพลง ดนตรี แสดงท่าทางและการเคลื่อนไหว',
          k2: '๖.๑) ชื่นชม มีความสุขและแสดงออกผ่านงานศิลปะ เสียงเพลง ดนตรี แสดงท่าทางและการเคลื่อนไหว',
          k3: '๖.๑) ชื่นชม มีความสุขและแสดงออกผ่านงานศิลปะ เสียงเพลง ดนตรี แสดงท่าทางและการเคลื่อนไหว'
        },
        ind_2_7: {
          k1: '๗.๑) แต่งตัว ใช้ห้องน้ำ ห้องส้วมโดยมีผู้ช่วยเหลือและรับประทานอาหารด้วยตนเอง',
          k2: '๗.๑) แต่งตัว ใช้ห้องน้ำ ห้องส้วมและรับประทานอาหารด้วยตนเอง',
          k3: '๗.๑) แต่งตัวได้คล่องแคล่ว รับประทานอาหารด้วยตนเอง ใช้และทำความสะอาดหลังใช้ห้องน้ำ ห้องส้วม'
        },
        ind_2_8: {
          k1: '๘.๑) เล่นและทำกิจกรรมร่วมกับเด็กที่แตกต่างไปจากตนเอง',
          k2: '๘.๑) เล่นและทำกิจกรรมร่วมกับเด็กที่แตกต่างไปจากตนเองและปฏิบัติตนอย่างสุภาพกับผู้อื่นที่แตกต่างไปจากตน',
          k3: '๘.๑) เล่นและทำกิจกรรมร่วมกับเด็กที่แตกต่างไปจากตนเอง ยอมรับความสามารถและความคิดเห็นของผู้อื่น'
        },

        // ด้านความเป็นพลเมือง และความเป็นไทย
        ind_3_1: {
          k1: '๑.๑) บอกหรือชี้ได้ว่า สิ่งใดเป็นของตนเองและสิ่งใดเป็นของผู้อื่น แสดงความรักเพื่อน มีเมตตาสัตว์เลี้ยงและแบ่งปันผู้อื่น',
          k2: '๑.๑) ขออนุญาตหรือรอคอย เมื่อต้องการสิ่งของของผู้อื่น แสดงความรักเพื่อน มีเมตตาต่อสัตว์เลี้ยงและแบ่งปันผู้อื่น',
          k3: '๑.๑) ขออนุญาตและรอคอยเมื่อต้องการสิ่งของของผู้อื่น แสดงความรักเพื่อนและมีเมตตาสัตว์เลี้ยง ช่วยเหลือและแบ่งปันผู้อื่น'
        },
        ind_3_2: {
          k1: '๒.๑ ไหว้ กล่าวคำทักทาย กล่าวคำขอบคุณ ขอโทษ สนใจร่วมกิจกรรมตามวัฒนธรรมและประเพณีไทย',
          k2: '๒.๑ ไหว้ กล่าวคำขอบคุณ ขอโทษ ร่วมกิจกรรมตามวัฒนธรรมและประเพณีไทย',
          k3: '๒.๑ ไหว้ กล่าวคำขอบคุณ ขอโทษ ปฏิบัติตนตามมารยาทไทยได้ตามกาลเทศะและร่วมกิจกรรมตามวัฒนธรรมและประเพณีไทย'
        },
        ind_3_3: {
          k1: '๓.๑) หยุดยืนเมื่อได้ยินเพลงชาติและเพลงสรรเสริญพระบารมี',
          k2: '๓.๑) ยืนตรงและร่วมร้องเพลงชาติไทยและเพลงสรรเสริญพระบารมี สนใจร่วมกิจกรรมที่เกี่ยวกับชาติ ศาสนาและพระมหากษัตริย์',
          k3: '๓.๑) ยืนตรงและร้องเพลงสรรเสริญพระบารมี ร่วมกิจกรรมที่เกี่ยวกับชาติ ศาสนาและพระมหากษัตริย์'
        },
        ind_3_4: {
          k1: '๔.๑ ใช้สิ่งของ เครื่องใช้อย่างประหยัด',
          k2: '๔.๑ ใช้สิ่งของ เครื่องใช้อย่างประหยัดและดูแลรักษาสิ่งของเครื่องใช้ของตนเอง',
          k3: '๔.๑ ใช้น้ำ ไฟฟ้าและสิ่งของเครื่องใช้อย่างประหยัด พอเพียงและนำกลับมาใช้ซ้ำ'
        },
        ind_3_5: {
          k1: '๕.๑ มีส่วนร่วมดูแลรักษาธรรมชาติ ต้นไม้ สัตว์เลี้ยง สิ่งแวดล้อมและทิ้งขยะถูกที่',
          k2: '๕.๑ มีส่วนร่วมดูแลรักษาธรรมชาติ ต้นไม้ สัตว์เลี้ยง สิ่งแวดล้อม คัดแยกขยะและทิ้งขยะถูกที่',
          k3: '๕.๑ มีการดูแลรักษาธรรมชาติ ต้นไม้ สัตว์เลี้ยง สาธารณสมบัติที่อยู่รอบตัวและสิ่งแวดล้อม นำวัสดุหรือสิ่งของ เครื่องใช้ที่ใช้แล้วมาใช้ซ้ำ หรือแปรรูปแล้วนำกลับมาใช้ใหม่ คัดแยกขยะและทิ้งขยะถูกที่'
        },
        ind_3_6: {
          k1: '๖.๑) เก็บของเล่น ของใช้เข้าที่ เข้าแถวตามลำดับก่อนหลัง ปฏิบัติตนเป็นผู้นำและผู้ตาม ยอมรับการประนีประนอมในการแก้ไขปัญหา',
          k2: '๖.๑) เก็บของเล่น ของใช้เข้าที่ เข้าแถวตามลำดับก่อนหลัง ปฏิบัติตนเป็นผู้นำและผู้ตาม มีส่วนร่วมในการแก้ปัญหาความขัดแย้งและประนีประนอม',
          k3: '๖.๑) เก็บของเล่น ของใช้เข้าที่ เข้าแถวตามลำดับก่อนหลัง ปฏิบัติตนเป็นผู้นำและผู้ตาม มีส่วนร่วม สร้างและปฏิบัติตามข้อตกลง เลือกวิธีการแก้ปัญหาและประนีประนอมในการแก้ไขปัญหา'
        },

        // ด้านสติปัญญา
        // ๔.๑ ภาษาและการรู้หนังสือ
        ind_4_1_1: {
          k1: '๑.๑ ฟังผู้อื่นพูดจนจบและสนทนาโต้ตอบเกี่ยวกับเรื่องที่ฟังให้ผู้อื่นเข้าใจ',
          k2: '๑.๑ ฟังผู้อื่นจนจบและสนทนาโต้ตอบสอดคล้องกับเรื่องที่ฟัง',
          k3: '๑.๑ ฟังผู้อื่นจนจบและสนทนาโต้ตอบอย่างต่อเนื่องและเชื่อมโยงกับเรื่องที่ฟัง แสดงความคิดเห็นและความรู้สึกด้วยประโยคสั้น ๆ'
        },
        ind_4_1_2: {
          k1: '๒.๑ เล่าเรื่องด้วยประโยคสั้น ๆ จากการฟังนิทาน หรือจากเหตุการณ์ในชีวิตประจำวัน',
          k2: '๒.๑ เล่าเรื่องด้วยประโยคต่อเนื่องจากการฟังนิทาน หรือเหตุการณ์ในชีวิตประจำวัน',
          k3: '๒.๑ เล่าเรื่องราวอย่างต่อเนื่องตามลำดับและตอบคำถามจากการฟังนิทาน เรื่องราว หรือจากเหตุการณ์ในชีวิตประจำวัน'
        },
        ind_4_1_3: {
          k1: '๓.๑ ถือหนังสือที่มีรูปภาพประกอบถูกด้าน เปิดและพลิกหน้าหนังสือจากหน้าแรกไปหน้าหลัง อ่านภาพและพูดด้วยภาษาของตนเอง',
          k2: '๓.๑ ชี้ชื่อเรื่องของหนังสือที่มีภาพประกอบ อ่านภาพ สัญลักษณ์ คำ พร้อมชี้หรือกวาดตามองข้อความตามบรรทัด อ่านภาพ และพูดข้อความด้วยภาษาของตน',
          k3: '๓.๑ ชี้หน้าปกและชื่อเรื่องของหนังสือที่มีภาพประกอบ พลิกหน้าหนังสือจากหน้าแรกไปหน้าหลังและอ่านภาพ สัญลักษณ์ คำ โดยชี้หรือกวาดตา มองจุดเริ่มต้นและจุดจบของข้อความ'
        },
        ind_4_1_4: {
          k1: '๔.๑ รู้ว่าภาพและข้อความมีความสัมพันธ์กัน ชี้ข้อความที่เห็นบ่อย ๆ',
          k2: '๔.๑ รู้จักตัวอักษรที่ประกอบเป็นคำที่มีความหมายกับเด็กและชี้คำหรือข้อความที่มีความหมายในชีวิตประจำวันหรือที่เห็นบ่อย ๆ',
          k3: '๔.๑ รู้จักคำและออกเสียงคำที่คุ้นเคย ชี้คำหรือข้อความที่เห็นบ่อย ๆ ชี้ตัวอักษรตัวแรกและอักษรตัวสุดท้ายของคำที่คุ้นเคย'
        },
        ind_4_1_5: {
          k1: '๕.๑ เขียนคล้ายตัวอักษรบางตัวเป็นรูปร่างที่เด็กคิดขึ้นเองอย่างมีทิศทาง',
          k2: '๕.๑ เขียนตัวอักษรที่รู้จักเพื่อสื่อความหมาย คัดลอกหรือเขียนตัวอักษรด้วยวิธีที่คิดขึ้นเอง มีทิศทางการเขียนจากซ้ายไปขวา',
          k3: '๕.๑ เขียนชื่อของตนเอง คำที่มีความหมายกับเด็กตามแบบ หรือด้วยวิธีคิดขึ้นเอง มีทิศทางการเขียนจากซ้ายไปขวา และบนลงล่าง เพื่อสื่อความหมายในชีวิตประจำวัน'
        },

        // ๔.๒ การคิดรวบยอดและการคิดคำนวณ
        ind_4_2_1: {
          k1: '๑.๑ บอกลักษณะของสิ่งต่าง ๆ จากการสังเกต โดยใช้ประสาทสัมผัส จับคู่ เปรียบเทียบหรือคัดแยกสิ่งต่าง ๆ ตามลักษณะหรือหน้าที่การใช้งาน',
          k2: '๑.๑ บอกลักษณะและส่วนประกอบของสิ่งต่าง ๆ จากการสังเกตโดยใช้ประสาทสัมผัส จับคู่และเปรียบเทียบความแตกต่างหรือความเหมือนของสิ่งต่าง ๆ จำแนกและจัดกลุ่มสิ่งต่าง ๆ ตามเกณฑ์ที่กำหนดขึ้นเอง',
          k3: '๑.๑ บอกลักษณะของส่วนประกอบการเปลี่ยนแปลงและความสัมพันธ์ของสิ่งต่าง ๆ จากการสังเกตโดยใช้ประสาทสัมผัส จับคู่ เปรียบเทียบ คัดแยก จัดกลุ่มและจำแนกสิ่งต่าง ๆ ตามเกณฑ์ที่กำหนดให้หรือกำหนดขึ้นเอง'
        },
        ind_4_2_2: {
          k1: '๒.๑ เรียงลำดับสิ่งของหรือเหตุการณ์อย่างน้อย ๓ ลำดับและต่อแบบรูปของสิ่งต่าง ๆ ในชีวิตประจำวัน',
          k2: '๒.๑ เรียงลำดับสิ่งของหรือเหตุการณ์อย่างน้อย ๔ ลำดับและต่อแบบรูปของสิ่งต่าง ๆ ในชีวิตประจำวัน',
          k3: '๒.๑ เรียงลำดับสิ่งของหรือเหตุการณ์อย่างน้อย ๕ ลำดับและสร้างแบบรูปต่าง ๆ ตามความคิดของตนเอง'
        },
        ind_4_2_3: {
          k1: '๓.๑ นับปากเปล่า ๑ ถึง ๑๐ ตามลำดับ บอกและแสดงจำนวนของสิ่งต่าง ๆ ในชีวิตประจำวันได้ตั้งแต่ ๑ - ๓',
          k2: '๓.๑ นับปากเปล่า ๑ - ๒๐ ตามลำดับ บอกและแสดงจำนวนของสิ่งต่าง ๆ ในชีวิตประจำวันได้ตั้งแต่ ๑ - ๕',
          k3: '๓.๑ นับปากเปล่า ๑ ถึง ๓๐ ตามลำดับ บอกและแสดงจำนวนของสิ่งต่าง ๆ ในชีวิตประจำวันได้ตั้งแต่ ๑ - ๑๐'
        },
        ind_4_2_4: {
          k1: '๔.๑ บอกตำแหน่งของตนเองเมื่อเทียบกับวัตถุ',
          k2: '๔.๑ บอกและแสดงตำแหน่งของสิ่งต่าง ๆ ด้วยคำพูด ท่าทาง การวาดภาพ และสัญลักษณ์',
          k3: '๔.๑ บอกตำแหน่ง ทิศทางและระยะทางของสิ่งต่าง ๆ เมื่อสังเกตจากมุมมองที่ต่างกันและสร้างแผนที่หรือแบบจำลองของสถานที่'
        },

        // ๔.๓ การคิดแก้ปัญหาและการตัดสินใจ
        ind_4_3_1: {
          k1: '๑.๑ ระบุปัญหาและแก้ปัญหาโดยลองผิดลองถูก',
          k2: '๑.๑ ระบุปัญหาและแก้ปัญหาโดยลองผิดลองถูก',
          k3: '๑.๑ ระบุปัญหาสร้างทางเลือก เลือกวิธีการและลงมือแก้ปัญหา'
        },
        ind_4_3_2: {
          k1: '๒.๑ ตัดสินใจในเรื่องง่าย ๆ',
          k2: '๒.๑ ตัดสินใจในเรื่องง่าย ๆ และเริ่มเรียนรู้ผลที่เกิดขึ้น',
          k3: '๒.๑ ตัดสินใจในเรื่องง่าย ๆ และยอมรับผลที่เกิดขึ้น'
        },

        // ๔.๔ การแสวงหาความรู้
        ind_4_4_1: {
          k1: '๑.๑ สนใจ กระตือรือร้นในการเข้าร่วมกิจกรรม',
          k2: '๑.๑ สนใจ กระตือรือร้นในการเข้าร่วมกิจกรรม และมีส่วนร่วมในการค้นหาคำตอบเกี่ยวกับธรรมชาติ สิ่งแวดล้อมและโลกรอบตัว',
          k3: '๑.๑ สนใจ กระตือรือร้นในการเข้าร่วมกิจกรรม มีส่วนร่วมและค้นหาคำตอบด้วยตนเองเกี่ยวกับธรรมชาติ สถานที่ สิ่งแวดล้อม เทคโนโลยีและโลกรอบตัว'
        },
        ind_4_4_2: {
          k1: '๒.๑ ค้นหาคำตอบเกี่ยวกับปัญหาหรือข้อสงสัยโดยการสังเกต สำรวจและตั้งคำถาม',
          k2: '๒.๑ ค้นหาคำตอบเกี่ยวกับปัญหาหรือข้อสงสัยโดยการสังเกต สำรวจและตั้งคำถาม และนำเสนอสิ่งที่ค้นพบ',
          k3: '๒.๑ ค้นหาคำตอบของปัญหาและข้อสงสัยด้วยวิธีการที่หลากหลายโดยการสังเกต สำรวจ ตั้งคำถาม วางแผน เก็บข้อมูลและนำเสนอสิ่งที่ค้นพบ'
        },

        // ๔.๕ จินตนาการและความคิดสร้างสรรค์
        ind_4_5_1: {
          k1: '๑.๑ สร้างผลงานศิลปะเพื่อสื่อสารความคิดความรู้สึกของตนเอง',
          k2: '๑.๑ สร้างผลงานศิลปะเพื่อสื่อสารความคิด ความรู้สึกของตนเอง โดยการดัดแปลงและแปลกใหม่จากเดิมหรือมีรายละเอียดเพิ่มขึ้น',
          k3: '๑.๑ สร้างผลงานศิลปะเพื่อสื่อสารความคิด ความรู้สึกของตนเองโดยการดัดแปลง แปลกใหม่จากเดิมและมีรายละเอียดเพิ่มขึ้น'
        },
        ind_4_5_2: {
          k1: '๒.๑ เคลื่อนไหวท่าทางเพื่อสื่อสารความคิดความรู้สึกของตนเอง',
          k2: '๒.๑ เคลื่อนไหวท่าทาง เพื่อสื่อสารความคิด ความรู้สึกของตนเองอย่างหลากหลายหรือแปลกใหม่',
          k3: '๒.๑ เคลื่อนไหวท่าทาง เพื่อสื่อสารความคิด ความรู้สึกของตนเองอย่างหลากหลายและแปลกใหม่'
        }
      };

      function getCurriculumStructure(level) {
        level = (level || 'k1').toLowerCase();
        function getDesc(indId) {
          if (DESC_MAP[indId] && DESC_MAP[indId][level]) {
            return DESC_MAP[indId][level];
          }
          return DESC_MAP[indId] ? DESC_MAP[indId].k1 : '';
        }

        return [
          {
            domainId: 'physical',
            domainClass: 'sita-domain-physical',
            domainIcon: 'fa-solid fa-person-running',
            domainName: 'ด้านสุขภาวะทางกาย',
            standards: [
              {
                stdId: 'std_physical',
                stdTitle: '',
                indicators: [
                  { id: 'ind_1_1', code: '๑)', title: 'มีสุขอนามัยและสุขนิสัยที่ดี', desc: getDesc('ind_1_1') },
                  { id: 'ind_1_2', code: '๒)', title: 'รักษาความปลอดภัยของตนเองและผู้อื่น', desc: getDesc('ind_1_2') },
                  { id: 'ind_1_3', code: '๓)', title: 'เคลื่อนไหวร่างกายอย่างคล่องแคล่ว ประสานสัมพันธ์กัน', desc: getDesc('ind_1_3') },
                  { id: 'ind_1_4', code: '๔)', title: 'ใช้มือ - ตา ประสานสัมพันธ์กัน', desc: getDesc('ind_1_4') }
                ]
              }
            ]
          },
          {
            domainId: 'emotional',
            domainClass: 'sita-domain-emotional',
            domainIcon: 'fa-solid fa-face-smile-beam',
            domainName: 'ด้านอารมณ์ จิตใจและสังคม',
            standards: [
              {
                stdId: 'std_emotional_social',
                stdTitle: '',
                indicators: [
                  { id: 'ind_2_1', code: '๑)', title: 'แสดงออกทางอารมณ์และความรู้สึกในสถานการณ์ต่าง ๆ', desc: getDesc('ind_2_1') },
                  { id: 'ind_2_2', code: '๒)', title: 'กำกับตนเองในการทำกิจกรรม', desc: getDesc('ind_2_2') },
                  { id: 'ind_2_3', code: '๓)', title: 'มีความสัมพันธ์ที่ดีกับผู้อื่น', desc: getDesc('ind_2_3') },
                  { id: 'ind_2_4', code: '๔)', title: 'มีความเห็นอกเห็นใจผู้อื่น', desc: getDesc('ind_2_4') },
                  { id: 'ind_2_5', code: '๕)', title: 'ยอมรับและรับผิดชอบในการตัดสินใจของตนเอง', desc: getDesc('ind_2_5') },
                  { id: 'ind_2_6', code: '๖)', title: 'มีสุนทรียภาพทางศิลปะ ดนตรีและการเคลื่อนไหว', desc: getDesc('ind_2_6') },
                  { id: 'ind_2_7', code: '๗)', title: 'ช่วยเหลือตนเองในการปฏิบัติกิจวัตรประจำวัน', desc: getDesc('ind_2_7') },
                  { id: 'ind_2_8', code: '๘)', title: 'ยอมรับความเหมือนและความแตกต่างทางสังคมและวัฒนธรรม', desc: getDesc('ind_2_8') }
                ]
              }
            ]
          },
          {
            domainId: 'social',
            domainClass: 'sita-domain-social',
            domainIcon: 'fa-solid fa-people-group',
            domainName: 'ด้านความเป็นพลเมือง และความเป็นไทย',
            standards: [
              {
                stdId: 'std_citizenship',
                stdTitle: '',
                indicators: [
                  { id: 'ind_3_1', code: '๑)', title: 'มีคุณธรรม จริยธรรมและจิตใจที่ดีงาม', desc: getDesc('ind_3_1') },
                  { id: 'ind_3_2', code: '๒)', title: 'มีมารยาทไทยและปฏิบัติตามวัฒนธรรมและประเพณีไทย', desc: getDesc('ind_3_2') },
                  { id: 'ind_3_3', code: '๓)', title: 'รักและภูมิใจในความเป็นไทย', desc: getDesc('ind_3_3') },
                  { id: 'ind_3_4', code: '๔)', title: 'ประหยัดและพอเพียง', desc: getDesc('ind_3_4') },
                  { id: 'ind_3_5', code: '๕)', title: 'ดูแลธรรมชาติและสิ่งแวดล้อม', desc: getDesc('ind_3_5') },
                  { id: 'ind_3_6', code: '๖)', title: 'มีวินัยในตนเองและปฏิบัติตนเป็นสมาชิกที่ดีของสังคม', desc: getDesc('ind_3_6') }
                ]
              }
            ]
          },
          {
            domainId: 'cognitive',
            domainClass: 'sita-domain-cognitive',
            domainIcon: 'fa-solid fa-lightbulb',
            domainName: 'ด้านสติปัญญา',
            standards: [
              {
                stdId: 'std_cognitive_lang',
                stdTitle: '๔.๑ ภาษาและการรู้หนังสือ',
                indicators: [
                  { id: 'ind_4_1_1', code: '๑)', title: 'ฟังและสนทนาโต้ตอบกับผู้อื่น', desc: getDesc('ind_4_1_1') },
                  { id: 'ind_4_1_2', code: '๒)', title: 'เล่าเรื่องให้ผู้อื่นเข้าใจ', desc: getDesc('ind_4_1_2') },
                  { id: 'ind_4_1_3', code: '๓)', title: 'อ่านภาพและสัญลักษณ์', desc: getDesc('ind_4_1_3') },
                  { id: 'ind_4_1_4', code: '๔)', title: 'มีความรู้เกี่ยวกับตัวอักษร', desc: getDesc('ind_4_1_4') },
                  { id: 'ind_4_1_5', code: '๕)', title: 'เขียนสื่อความหมายอิสระในชีวิตประจำวัน', desc: getDesc('ind_4_1_5') }
                ]
              },
              {
                stdId: 'std_cognitive_math',
                stdTitle: '๔.๒ การคิดรวบยอดและการคิดคำนวณ',
                indicators: [
                  { id: 'ind_4_2_1', code: '๑)', title: 'จับคู่ เปรียบเทียบ จำแนกและจัดกลุ่มสิ่งต่าง ๆ ในชีวิตประจำวัน', desc: getDesc('ind_4_2_1') },
                  { id: 'ind_4_2_2', code: '๒)', title: 'เรียงลำดับและแสดงแบบรูปของสิ่งต่าง ๆ ในชีวิตประจำวัน', desc: getDesc('ind_4_2_2') },
                  { id: 'ind_4_2_3', code: '๓)', title: 'รู้ค่าของจำนวนและใช้จำนวนและตัวเลขในชีวิตประจำวัน', desc: getDesc('ind_4_2_3') },
                  { id: 'ind_4_2_4', code: '๔)', title: 'รับรู้มิติสัมพันธ์ของสิ่งต่าง ๆ ในชีวิตประจำวัน', desc: getDesc('ind_4_2_4') }
                ]
              },
              {
                stdId: 'std_cognitive_prob',
                stdTitle: '๔.๓ การคิดแก้ปัญหาและการตัดสินใจ',
                indicators: [
                  { id: 'ind_4_3_1', code: '๑)', title: 'แก้ปัญหาต่าง ๆ ในชีวิตประจำวัน', desc: getDesc('ind_4_3_1') },
                  { id: 'ind_4_3_2', code: '๒)', title: 'ใช้เหตุผลในการตัดสินใจ', desc: getDesc('ind_4_3_2') }
                ]
              },
              {
                stdId: 'std_cognitive_inq',
                stdTitle: '๔.๔ การแสวงหาความรู้',
                indicators: [
                  { id: 'ind_4_4_1', code: '๑', title: 'กระตือรือร้นในการเรียนรู้', desc: getDesc('ind_4_4_1') },
                  { id: 'ind_4_4_2', code: '๒.', title: 'ค้นหาคำตอบเกี่ยวกับปัญหาหรือข้อสงสัยโดยใช้การสืบเสาะหาความรู้', desc: getDesc('ind_4_4_2') }
                ]
              },
              {
                stdId: 'std_cognitive_cre',
                stdTitle: '๔.๕ จินตนาการและความคิดสร้างสรรค์',
                indicators: [
                  { id: 'ind_4_5_1', code: '๑.', title: 'ทำงานศิลปะตามจินตนาการและความคิดสร้างสรรค์', desc: getDesc('ind_4_5_1') },
                  { id: 'ind_4_5_2', code: '๒.', title: 'แสดงท่าทาง/เคลื่อนไหวตามจินตนาการอย่างสร้างสรรค์', desc: getDesc('ind_4_5_2') }
                ]
              }
            ]
          }
        ];
      }

      var state = {
        currentLevel: 'k1',
        currentRecordId: null,
        historyPage: 1,
        historyTotalPages: 1,
        autosaveTimer: null,
        cloudSyncTimer: null,
        cachedStudents: null,
        isLoadingAssessment: false,
        isSyncing: false,
        hasPendingSync: false,
        historySearchTimer: null,
        studentLookupTimer: null,
        lastSyncToastTime: 0,
        currentReportData: null,
        currentReportClassroomList: null,
        reportMode: 'booklet'
      };

      /**
       * คำนวณวันที่ปัจจุบันในรูปแบบไทย (วว/ดด/ปปปป พ.ศ.)
       */
      function getThaiCurrentDateStr() {
        var now = new Date();
        var dd = String(now.getDate()).padStart(2, '0');
        var mm = String(now.getMonth() + 1).padStart(2, '0');
        var yyyyBE = now.getFullYear() + 543;
        return dd + '/' + mm + '/' + yyyyBE;
      }

      /**
       * กำหนดวันที่ปัจจุบันในฟอร์มเป็นแบบไทย (พ.ศ.) และอัปเดตเวลาอัตโนมัติ
       */
      function initFormDate(forceUpdate) {
        var dateInput = document.getElementById('sita-wall-input-date');
        if (dateInput && (!dateInput.value || forceUpdate)) {
          dateInput.value = getThaiCurrentDateStr();
        }
      }

      /**
       * เริ่มต้นตัวเลือกภาคเรียน (2 ภาคเรียน) และปีการศึกษาปัจจุบันอัตโนมัติ พร้อมดูย้อนหลังได้
       */
      function initTermAndYearOptions() {
        var now = new Date();
        var currentYearBE = now.getFullYear() + 543;
        var currentMonth = now.getMonth(); // 0-11
        // เทอม 1: พ.ค. - ต.ค. (เดือน 4-9), เทอม 2: พ.ย. - เม.ย.
        var defaultTerm = '1/' + currentYearBE;
        if (currentMonth >= 10 || currentMonth < 4) {
          var termYearBE = (currentMonth < 4) ? (currentYearBE - 1) : currentYearBE;
          defaultTerm = '2/' + termYearBE;
        }

        var selectTerm = document.getElementById('sita-wall-select-term');
        if (selectTerm) {
          var options = [
            { val: '1/' + currentYearBE, label: 'ภาคเรียนที่ 1 / ' + currentYearBE + (defaultTerm === '1/' + currentYearBE ? ' (ปัจจุบัน)' : '') },
            { val: '2/' + currentYearBE, label: 'ภาคเรียนที่ 2 / ' + currentYearBE + (defaultTerm === '2/' + currentYearBE ? ' (ปัจจุบัน)' : '') },
            { val: '1/' + (currentYearBE + 1), label: 'ภาคเรียนที่ 1 / ' + (currentYearBE + 1) },
            { val: '2/' + (currentYearBE - 1), label: 'ภาคเรียนที่ 2 / ' + (currentYearBE - 1) + ' (ย้อนหลัง)' },
            { val: '1/' + (currentYearBE - 1), label: 'ภาคเรียนที่ 1 / ' + (currentYearBE - 1) + ' (ย้อนหลัง)' },
            { val: '2/' + (currentYearBE - 2), label: 'ภาคเรียนที่ 2 / ' + (currentYearBE - 2) + ' (ย้อนหลัง)' },
            { val: '1/' + (currentYearBE - 2), label: 'ภาคเรียนที่ 1 / ' + (currentYearBE - 2) + ' (ย้อนหลัง)' }
          ];
          selectTerm.innerHTML = '';
          for (var i = 0; i < options.length; i++) {
            var opt = document.createElement('option');
            opt.value = options[i].val;
            opt.textContent = options[i].label;
            if (options[i].val === defaultTerm) opt.selected = true;
            selectTerm.appendChild(opt);
          }
        }

        var selectYear = document.getElementById('sita-wall-filter-history-year');
        if (selectYear && selectYear.options.length <= 1) {
          var years = [currentYearBE, currentYearBE - 1, currentYearBE - 2, currentYearBE - 3];
          for (var y = 0; y < years.length; y++) {
            var yOpt = document.createElement('option');
            yOpt.value = String(years[y]);
            yOpt.textContent = 'ปีการศึกษา ' + years[y] + (years[y] === currentYearBE ? ' (ปัจจุบัน)' : '');
            selectYear.appendChild(yOpt);
          }
        }
      }

      /**
       * ปรับข้อมูลเพศให้อยู่ในรูปแบบ 'ชาย' หรือ 'หญิง' อย่างสม่ำเสมอ
       */
      function normalizeClientGender(val, fullName) {
        var g = preserveZero(val).toLowerCase();
        var n = preserveZero(fullName).toLowerCase();
        if (g.indexOf('หญิง') !== -1 || g.indexOf('ญ') !== -1 || g === 'f' || g === 'female' || n.indexOf('ด.ญ.') !== -1 || n.indexOf('เด็กหญิง') !== -1) {
          return 'หญิง';
        }
        if (g.indexOf('ชาย') !== -1 || g.indexOf('ช') !== -1 || g === 'm' || g === 'male' || n.indexOf('ด.ช.') !== -1 || n.indexOf('เด็กชาย') !== -1) {
          return 'ชาย';
        }
        return g ? g : 'ชาย';
      }

      /**
       * ค้นหาและดึงข้อมูลนักเรียน (ชื่อ-นามสกุล, ห้อง, เพศ) อัตโนมัติเมื่อพิมพ์รหัสนักเรียน
       */
      function autoLookupStudent(inputVal, immediate) {
        var cleanId = preserveZero(inputVal).toLowerCase();
        if (!cleanId) return;

        function fillStudent(s) {
          if (!s) return;
          var idInput = document.getElementById('sita-wall-input-student-id');
          var nameInput = document.getElementById('sita-wall-input-student-name');
          var classInput = document.getElementById('sita-wall-input-classroom');
          var genderSelect = document.getElementById('sita-wall-select-gender');

          if (idInput && s.studentId) idInput.value = s.studentId;
          if (nameInput) nameInput.value = s.fullName || '';
          if (classInput) classInput.value = s.classroom || '';
          if (genderSelect) {
            var g = normalizeClientGender(s.gender, s.fullName);
            if (g) genderSelect.value = g;
          }

          // ยกเลิก timer การบันทึกอัตโนมัติที่ค้างอยู่ทันที เพื่อป้องกันการบันทึกทับด้วยค่าเริ่มต้น
          if (state.cloudSyncTimer) {
            clearTimeout(state.cloudSyncTimer);
            state.cloudSyncTimer = null;
          }

          // ตรวจสอบและระบุระดับชั้น (อนุบาล 1 / อนุบาล 2 / อนุบาล 3)
          var targetLevel = 'k1';
          var clsLower = (s.classroom || '').toLowerCase();
          if (clsLower.indexOf('อ.3') !== -1 || clsLower.indexOf('อนุบาล 3') !== -1 || clsLower.indexOf('อนุบาลปีที่ 3') !== -1 || clsLower.indexOf('k3') !== -1 || /(?:^|[^\d])3\//.test(clsLower)) {
            targetLevel = 'k3';
          } else if (clsLower.indexOf('อ.2') !== -1 || clsLower.indexOf('อนุบาล 2') !== -1 || clsLower.indexOf('อนุบาลปีที่ 2') !== -1 || clsLower.indexOf('k2') !== -1 || /(?:^|[^\d])2\//.test(clsLower)) {
            targetLevel = 'k2';
          } else if (clsLower.indexOf('อ.1') !== -1 || clsLower.indexOf('อนุบาล 1') !== -1 || clsLower.indexOf('อนุบาลปีที่ 1') !== -1 || clsLower.indexOf('k1') !== -1 || /(?:^|[^\d])1\//.test(clsLower)) {
            targetLevel = 'k1';
          }

          if (targetLevel !== state.currentLevel) {
            switchLevel(targetLevel);
          }

          updateGrowthEvaluation();

          var levelLabel = (targetLevel === 'k1') ? 'อนุบาล 1' : (targetLevel === 'k2') ? 'อนุบาล 2' : 'อนุบาล 3';
          showToast('พบข้อมูลนักเรียน', (s.fullName || s.studentId) + ' (' + (s.classroom || '') + ' / ' + levelLabel + ')', 'info', 2500);

          // ตรวจสอบและดึงข้อมูลการประเมินเดิมในปีการศึกษาที่เลือก (ถ้าเคยประเมินไว้แล้ว)
          checkAndLoadExistingAssessment(s.studentId);
        }

        // 1. ค้นหาใน state.cachedStudents ทันที (0ms)
        if (state.cachedStudents && state.cachedStudents.length > 0) {
          var cleanNoZero = cleanId.replace(/^0+/, '');
          for (var i = 0; i < state.cachedStudents.length; i++) {
            var stu = state.cachedStudents[i];
            var sid = preserveZero(stu.studentId).toLowerCase();
            var sidNoZero = sid.replace(/^0+/, '');
            var snid = preserveZero(stu.nationalId).toLowerCase();
            var snidNoZero = snid.replace(/^0+/, '');
            if (sid === cleanId || (cleanNoZero !== '' && sidNoZero === cleanNoZero) ||
                snid === cleanId || (cleanNoZero !== '' && snidNoZero === cleanNoZero)) {
              fillStudent(stu);
              return;
            }
          }
        }

        // 2. หากยังไม่พบในแคช ให้สืบค้นจาก Backend (ดีเลย์ 300ms หรือทันทีเมื่อกด Enter/Change)
        if (state.studentLookupTimer) clearTimeout(state.studentLookupTimer);
        var delay = immediate ? 0 : 300;
        state.studentLookupTimer = setTimeout(function () {
          google.script.run
            .withSuccessHandler(function (res) {
              if (res && res.students && res.students.length > 0) {
                var cleanNoZero = cleanId.replace(/^0+/, '');
                var matched = null;
                for (var j = 0; j < res.students.length; j++) {
                  var cur = res.students[j];
                  var curId = preserveZero(cur.studentId).toLowerCase();
                  var curNoZero = curId.replace(/^0+/, '');
                  var curNatId = preserveZero(cur.nationalId).toLowerCase();
                  var curNatNoZero = curNatId.replace(/^0+/, '');
                  if (curId === cleanId || (cleanNoZero !== '' && curNoZero === cleanNoZero) ||
                      curNatId === cleanId || (cleanNoZero !== '' && curNatNoZero === cleanNoZero)) {
                    matched = cur;
                    break;
                  }
                }
                // ถ้าสืบค้นแบบเจาะจงแล้วพบผลลัพธ์ 1 คน ให้ใช้คนนั้นทันที
                if (!matched && res.students.length === 1) {
                  matched = res.students[0];
                }
                if (matched) {
                  if (!state.cachedStudents) state.cachedStudents = [];
                  var exists = state.cachedStudents.some(function (x) { return x.studentId === matched.studentId; });
                  if (!exists) state.cachedStudents.push(matched);
                  fillStudent(matched);
                } else if (immediate) {
                  showToast('ไม่พบข้อมูล', 'ไม่พบรหัสนักเรียน ' + inputVal + ' ในฐานข้อมูล', 'warning', 3000);
                }
              } else if (immediate) {
                showToast('ไม่พบข้อมูล', 'ไม่พบรหัสนักเรียน ' + inputVal + ' ในฐานข้อมูล', 'warning', 3000);
              }
            })
            .withFailureHandler(function (err) {
              handleApiFailure(err, 'ค้นหาข้อมูลนักเรียนไม่สำเร็จ');
            })
            .apiGetStudents(cleanId, '', 1, 10);
        }, delay);
      }

      /**
       * ดึงข้อมูลการประเมินเดิมของนักเรียนตามรหัสและปีการศึกษา/เทอม/รอบที่เลือก
       * หากเคยประเมินไว้แล้ว จะดึงข้อมูลเก่ามาแสดง พร้อมการประเมินเดิมด้วย
       */
      function checkAndLoadExistingAssessment(studentId) {
        var cleanId = preserveZero(studentId);
        if (!cleanId) return;

        // ยกเลิก timer การบันทึกอัตโนมัติ และเปิด Loading Lock เพื่อป้องกันการบันทึกทับ
        if (state.cloudSyncTimer) {
          clearTimeout(state.cloudSyncTimer);
          state.cloudSyncTimer = null;
        }
        state.currentRecordId = null; // รีเซ็ตรหัสรายการเดิมทันที ป้องกันการบันทึกทับข้ามรอบประเมิน
        state.isLoadingAssessment = true;

        var termYearSelect = document.getElementById('sita-wall-select-term');
        var roundSelect = document.getElementById('sita-wall-select-round');
        var termYearVal = termYearSelect ? termYearSelect.value : '';
        var roundVal = roundSelect ? roundSelect.value : '';

        var yearMatch = termYearVal.match(/\d{4}/);
        var academicYear = yearMatch ? yearMatch[0] : String(new Date().getFullYear() + 543);

        google.script.run
          .withSuccessHandler(function (res) {
            if (res && res.found) {
              state.currentRecordId = res.recordId;

              // อัปเดตข้อมูลการประเมินเดิม
              if (res.assessmentDate) {
                var dVal = res.assessmentDate;
                if (/^\d{4}-\d{2}-\d{2}$/.test(dVal)) {
                  var parts = dVal.split('-');
                  dVal = parts[2] + '/' + parts[1] + '/' + (parseInt(parts[0], 10) + 543);
                }
                document.getElementById('sita-wall-input-date').value = dVal;
              }
              if (res.weight) document.getElementById('sita-wall-input-weight').value = res.weight;
              if (res.height) document.getElementById('sita-wall-input-height').value = res.height;
              if (res.gender) document.getElementById('sita-wall-select-gender').value = normalizeClientGender(res.gender, res.fullName);
              if (res.remarks && res.remarks !== '-') document.getElementById('sita-wall-textarea-remarks').value = res.remarks;

              // เติมคะแนนการประเมินเดิมครบทั้ง 35 ตัวบ่งชี้
              if (res.indicators) {
                for (var indId in res.indicators) {
                  var sel = document.getElementById(indId);
                  if (sel) {
                    sel.value = res.indicators[indId];
                    applySelectScoreColor(sel);
                  }
                }
              }

              updateGrowthEvaluation();
              showToast('โหลดผลการประเมินเดิมแล้ว', 'แสดงคะแนนและข้อมูลเดิมของ ' + (res.fullName || cleanId), 'info', 2500);
            } else {
              state.currentRecordId = null;
              initFormDate(true);
              document.getElementById('sita-wall-input-weight').value = '';
              document.getElementById('sita-wall-input-height').value = '';
              document.getElementById('sita-wall-textarea-remarks').value = '';
              var selects = document.querySelectorAll('#sita-wall-curriculum-container select');
              for (var s = 0; s < selects.length; s++) {
                selects[s].value = '3';
                applySelectScoreColor(selects[s]);
              }
              updateGrowthEvaluation();
              showToast('รอบประเมินใหม่', 'ยังไม่มีข้อมูลการประเมินใน ' + (roundVal || 'รอบนี้') + ' ระบบจะบันทึกเป็นแถวใหม่', 'info', 3000);
            }
            state.isLoadingAssessment = false;
          })
          .withFailureHandler(function (err) {
            handleApiFailure(err, 'ไม่สามารถดึงข้อมูลผลการประเมินเดิมได้');
            state.isLoadingAssessment = false;
          })
          .apiGetStudentAssessmentForYear(cleanId, academicYear, termYearVal, roundVal);
      }

      /**
       * สลับระดับชั้นการประเมิน (อนุบาล 1 / อนุบาล 2 / อนุบาล 3)
       */
      function switchLevel(level) {
        level = (level || 'k1').toLowerCase();
        if (level !== 'k1' && level !== 'k2' && level !== 'k3') level = 'k1';
        state.currentLevel = level;

        // ปรับแต่งสถานะปุ่มแท็บ
        var tabK1 = document.getElementById('sita-wall-tab-btn-k1');
        var tabK2 = document.getElementById('sita-wall-tab-btn-k2');
        var tabK3 = document.getElementById('sita-wall-tab-btn-k3');
        var tabHist = document.getElementById('sita-wall-tab-btn-history');

        if (tabK1) tabK1.classList.toggle('active', level === 'k1');
        if (tabK2) tabK2.classList.toggle('active', level === 'k2');
        if (tabK3) tabK3.classList.toggle('active', level === 'k3');
        if (tabHist) tabHist.classList.remove('active');

        // แสดงพาเนลฟอร์ม
        var panelForm = document.getElementById('sita-wall-panel-form');
        var panelHist = document.getElementById('sita-wall-panel-history');
        if (panelForm) {
          panelForm.classList.add('active');
          panelForm.classList.remove('sita-theme-k1', 'sita-theme-k2', 'sita-theme-k3');
          panelForm.classList.add('sita-theme-' + level);
        }
        if (panelHist) panelHist.classList.remove('active');

        // อัปเดตหัวข้อและเกณฑ์ตามระดับชั้น
        var levelTitleEl = document.getElementById('sita-wall-form-level-title');
        var growthTitleEl = document.getElementById('sita-wall-growth-title');
        if (level === 'k1') {
          if (levelTitleEl) levelTitleEl.innerHTML = '<i class="fa-solid fa-shapes" style="color: #059669;"></i> แบบบันทึกพัฒนาการนักเรียนปฐมวัย - ชั้นอนุบาล 1 (อายุ 3 ปี / เล่ม อบ.2/1)';
          if (growthTitleEl) growthTitleEl.innerHTML = '<i class="fa-solid fa-heart-pulse" style="color: #059669;"></i> เกณฑ์มาตรฐานการเจริญเติบโต กรมอนามัย กระทรวงสาธารณสุข (อายุ 3 ปี)';
        } else if (level === 'k2') {
          if (levelTitleEl) levelTitleEl.innerHTML = '<i class="fa-solid fa-cubes" style="color: #0284c7;"></i> แบบบันทึกพัฒนาการนักเรียนปฐมวัย - ชั้นอนุบาล 2 (อายุ 4 ปี / เล่ม อบ.2/2)';
          if (growthTitleEl) growthTitleEl.innerHTML = '<i class="fa-solid fa-heart-pulse" style="color: #0284c7;"></i> เกณฑ์มาตรฐานการเจริญเติบโต กรมอนามัย กระทรวงสาธารณสุข (อายุ 4 ปี)';
        } else if (level === 'k3') {
          if (levelTitleEl) levelTitleEl.innerHTML = '<i class="fa-solid fa-star" style="color: #7c3aed;"></i> แบบบันทึกพัฒนาการนักเรียนปฐมวัย - ชั้นอนุบาล 3 (อายุ 5 ปี / เล่ม อบ.2/3)';
          if (growthTitleEl) growthTitleEl.innerHTML = '<i class="fa-solid fa-heart-pulse" style="color: #7c3aed;"></i> เกณฑ์มาตรฐานการเจริญเติบโต กรมอนามัย กระทรวงสาธารณสุข (อายุ 5 ปี)';
        }

        var container = document.getElementById('sita-wall-curriculum-container');
        if (container && container.children.length > 0) {
          // Zero-Flicker In-Place Morphing: ปรับเปลี่ยนข้อความสภาพที่พึงประสงค์ทันทีโดยไม่ต้องทำลายและสร้าง DOM ใหม่
          for (var indId in DESC_MAP) {
            var sel = document.getElementById(indId);
            if (sel) {
              var row = sel.closest ? sel.closest('.sita-wall-indicator-row') : null;
              if (!row && sel.parentElement && sel.parentElement.parentElement) {
                row = sel.parentElement.parentElement;
              }
              if (row) {
                var textEl = row.querySelector('.sita-wall-capability-text') || row.querySelector('.sita-wall-indicator-desc');
                if (textEl && DESC_MAP[indId] && DESC_MAP[indId][level]) {
                  textEl.textContent = DESC_MAP[indId][level];
                }
              }
            }
          }
        } else {
          // จดจำคะแนนที่เลือกไว้ก่อนหน้า
          var curScores = {};
          var existingSelects = document.querySelectorAll('#sita-wall-curriculum-container select');
          for (var i = 0; i < existingSelects.length; i++) {
            curScores[existingSelects[i].id] = existingSelects[i].value;
          }

          // เรนเดอร์ตัวบ่งชี้และสภาพที่พึงประสงค์ตามระดับชั้น
          renderCurriculumForm();

          // คืนค่าคะแนนเดิมที่เคยเลือกไว้
          for (var indKey in curScores) {
            var selEl = document.getElementById(indKey);
            if (selEl) {
              selEl.value = curScores[indKey];
              applySelectScoreColor(selEl);
            }
          }
        }

        updateGrowthEvaluation();
      }

      /**
       * สลับแท็บหลักของแอปพลิเคชัน
       */
      function switchTab(tab) {
        if (tab === 'k1' || tab === 'k2' || tab === 'k3' || tab === 'form') {
          var lvl = (tab === 'form') ? state.currentLevel : tab;
          switchLevel(lvl);
          return;
        }

        var tabK1 = document.getElementById('sita-wall-tab-btn-k1');
        var tabK2 = document.getElementById('sita-wall-tab-btn-k2');
        var tabK3 = document.getElementById('sita-wall-tab-btn-k3');
        var tabHist = document.getElementById('sita-wall-tab-btn-history');

        var panelForm = document.getElementById('sita-wall-panel-form');
        var panelHist = document.getElementById('sita-wall-panel-history');

        if (tabK1) tabK1.classList.remove('active');
        if (tabK2) tabK2.classList.remove('active');
        if (tabK3) tabK3.classList.remove('active');
        if (tabHist) tabHist.classList.remove('active');

        if (panelForm) panelForm.classList.remove('active');
        if (panelHist) panelHist.classList.remove('active');

        if (tab === 'history') {
          if (tabHist) tabHist.classList.add('active');
          if (panelHist) panelHist.classList.add('active');
          loadAssessmentHistory();
        }
      }

      /**
       * ปรับเปลี่ยนสีและไฮไลต์ของ Select ตามระดับคะแนน (3 = ดี, 2 = พอใช้, 1 = ควรส่งเสริม) พร้อม Tactile Pop Animation
       */
      function applySelectScoreColor(sel) {
        if (!sel) return;
        sel.classList.remove('sita-score-select-1', 'sita-score-select-2', 'sita-score-select-3', 'sita-score-pop');
        var row = sel.closest ? sel.closest('.sita-wall-indicator-row') : (sel.parentElement ? sel.parentElement.parentElement : null);
        if (row) {
          row.classList.remove('sita-row-level-1', 'sita-row-level-2', 'sita-row-level-3');
        }
        if (sel.value === '3') {
          sel.classList.add('sita-score-select-3', 'sita-score-pop');
          if (row) row.classList.add('sita-row-level-3');
        } else if (sel.value === '2') {
          sel.classList.add('sita-score-select-2', 'sita-score-pop');
          if (row) row.classList.add('sita-row-level-2');
        } else if (sel.value === '1') {
          sel.classList.add('sita-score-select-1', 'sita-score-pop');
          if (row) row.classList.add('sita-row-level-1');
        }
      }

      /**
       * อัปเดตแถบสถานะการบันทึกอัตโนมัติ (Live Auto-Sync Status)
       */
      function updateSyncStatus(status, text) {
        var topBadge = document.getElementById('sita-wall-autosave-indicator');
        var topText = document.getElementById('sita-wall-autosave-text');

        if (topBadge && topText) {
          if (status === 'saving') {
            topBadge.classList.add('saving');
            topText.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกอัตโนมัติ...';
          } else if (status === 'success') {
            topBadge.classList.remove('saving');
            topText.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกลงฐานข้อมูลอัตโนมัติแล้ว (' + text + ')';
          } else if (status === 'idle') {
            topBadge.classList.remove('saving');
            topText.innerHTML = '<i class="fa-solid fa-cloud"></i> ระบบบันทึกอัตโนมัติพร้อม';
          }
        }
      }

      /**
       * รักษาเลขศูนย์นำหน้า (Zero Truncation Prevention)
       */
      function preserveZero(str) {
        if (str === null || str === undefined) return '';
        return String(str).trim();
      }

      /**
       * ป้องกัน XSS (Cross-Site Scripting) แปลงอักขระพิเศษเป็น HTML Entities
       */
      function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      }

      /**
       * Slide-in Right Toast Notification Engine พร้อม Countdown Progress Bar
       */
      function showToast(title, message, type, durationMs) {
        durationMs = durationMs || 3000;
        type = type || 'info';

        var container = document.getElementById('sita-wall-toast-container');
        if (!container) return;

        var iconClasses = {
          success: 'fa-solid fa-circle-check',
          error: 'fa-solid fa-circle-xmark',
          warning: 'fa-solid fa-triangle-exclamation',
          info: 'fa-solid fa-circle-info'
        };

        var toast = document.createElement('div');
        toast.className = 'sita-wall-toast sita-wall-toast-' + type;

        var body = document.createElement('div');
        body.className = 'sita-wall-toast-body';

        var iconEl = document.createElement('div');
        iconEl.className = 'sita-wall-toast-icon';
        var iconI = document.createElement('i');
        iconI.className = iconClasses[type] || iconClasses.info;
        iconEl.appendChild(iconI);

        var content = document.createElement('div');
        content.className = 'sita-wall-toast-content';

        var titleEl = document.createElement('div');
        titleEl.className = 'sita-wall-toast-title';
        titleEl.textContent = title;

        var descEl = document.createElement('div');
        descEl.className = 'sita-wall-toast-desc';
        descEl.textContent = message;

        content.appendChild(titleEl);
        content.appendChild(descEl);

        var closeBtn = document.createElement('button');
        closeBtn.className = 'sita-wall-toast-close';
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';

        var progress = document.createElement('div');
        progress.className = 'sita-wall-toast-progress';
        var progressBar = document.createElement('div');
        progressBar.className = 'sita-wall-toast-progress-bar';
        progressBar.style.animationDuration = durationMs + 'ms';
        progress.appendChild(progressBar);

        body.appendChild(iconEl);
        body.appendChild(content);
        body.appendChild(closeBtn);
        toast.appendChild(body);
        toast.appendChild(progress);
        container.appendChild(toast);

        var timerId = setTimeout(function () {
          removeToast(toast);
        }, durationMs);

        closeBtn.addEventListener('click', function () {
          clearTimeout(timerId);
          removeToast(toast);
        });
      }

      function removeToast(toast) {
        if (!toast || !toast.parentNode) return;
        toast.style.animation = 'sitaSlideInRight 0.3s ease-in reverse forwards';
        setTimeout(function () {
          if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 300);
      }

      /**
       * ตัวจัดการข้อผิดพลาดจากการเรียก API (พร้อมตรวจจับ HTTP 401 และแจ้งเตือนวิธีแก้ไข)
       */
      function handleApiFailure(err, defaultMsg) {
        var errStr = String(err && err.message ? err.message : err);
        console.warn('API Error:', defaultMsg, errStr);
        if (errStr.indexOf('401') !== -1 || errStr.indexOf('NetworkError') !== -1) {
          showToast(
            'การเชื่อมต่อถูกจำกัด (HTTP 401)',
            'กรุณาเปิดในหน้าต่างไม่ระบุตัวตน (Incognito) หรือตรวจสอบว่าไม่มีการล็อกอินบัญชี Google หลายบัญชีพร้อมกัน',
            'warning',
            8000
          );
        } else if (defaultMsg) {
          showToast('ข้อผิดพลาด', defaultMsg, 'error', 4000);
        }
      }

      // Render Curriculum 2560 Form
      function renderCurriculumForm() {
        var container = document.getElementById('sita-wall-curriculum-container');
        if (!container) return;
        container.innerHTML = '';

        var curriculum = getCurriculumStructure(state.currentLevel);

        for (var d = 0; d < curriculum.length; d++) {
          var domain = curriculum[d];
          var domainSection = document.createElement('div');
          domainSection.className = 'sita-wall-domain-section ' + domain.domainClass;

          var domainHeader = document.createElement('div');
          domainHeader.className = 'sita-wall-domain-header';
          domainHeader.innerHTML = '<i class="' + domain.domainIcon + '"></i> ' + domain.domainName;
          domainSection.appendChild(domainHeader);

          for (var s = 0; s < domain.standards.length; s++) {
            var std = domain.standards[s];
            var stdBlock = document.createElement('div');
            stdBlock.className = 'sita-wall-standard-block';

            if (std.stdTitle) {
              var stdTitle = document.createElement('div');
              stdTitle.className = 'sita-wall-standard-title';
              stdTitle.innerHTML = '<i class="fa-solid fa-bookmark"></i> ' + std.stdTitle;
              stdBlock.appendChild(stdTitle);
            }

            for (var i = 0; i < std.indicators.length; i++) {
              var ind = std.indicators[i];
              var row = document.createElement('div');
              row.className = 'sita-wall-indicator-row';

              var info = document.createElement('div');
              info.className = 'sita-wall-indicator-info';
              info.innerHTML = '<span class="sita-wall-indicator-code">' + ind.code + '</span><strong>' + ind.title + '</strong><div class="sita-wall-indicator-desc"><span class="sita-wall-capability-badge">ความสามารถของผู้เรียน:</span><span class="sita-wall-capability-text">' + ind.desc + '</span></div>';

              var selectWrap = document.createElement('div');
              selectWrap.className = 'sita-wall-indicator-score-select';

              var select = document.createElement('select');
              select.id = ind.id;
              select.className = 'sita-wall-select';
              select.setAttribute('data-domain', domain.domainId);
              select.innerHTML = [
                '<option value="3" selected>3 - ดี (ปฏิบัติได้ดี)</option>',
                '<option value="2">2 - พอใช้ (มีผู้ชี้แนะ)</option>',
                '<option value="1">1 - ควรส่งเสริม (ชี้แนะพิเศษ)</option>'
              ].join('');

              applySelectScoreColor(select);

              select.addEventListener('change', function () {
                applySelectScoreColor(this);
                triggerAutosave(600);
              });

              selectWrap.appendChild(select);
              row.appendChild(info);
              row.appendChild(selectWrap);
              stdBlock.appendChild(row);
            }
            domainSection.appendChild(stdBlock);
          }
          container.appendChild(domainSection);
        }
      }

      // Department of Health Growth Matching (รองรับอายุ 3, 4, 5 ปี)
      function updateGrowthEvaluation() {
        var weight = parseFloat(document.getElementById('sita-wall-input-weight').value) || 0;
        var height = parseFloat(document.getElementById('sita-wall-input-height').value) || 0;
        var gender = document.getElementById('sita-wall-select-gender').value;

        var nutritionEl = document.getElementById('sita-wall-badge-nutrition');
        var heightEl = document.getElementById('sita-wall-badge-height');
        var weightEl = document.getElementById('sita-wall-badge-weight');

        if (weight <= 0 || height <= 0) {
          nutritionEl.textContent = 'รอระบุข้อมูล';
          heightEl.textContent = 'รอระบุข้อมูล';
          weightEl.textContent = 'รอระบุข้อมูล';
          return;
        }

        var ageYears = 3;
        if (state.currentLevel === 'k2') ageYears = 4;
        else if (state.currentLevel === 'k3') ageYears = 5;

        // Weight-for-Height
        var expectedWeight = (height - 100) * 0.9;
        if (gender === 'หญิง' && height < 90) expectedWeight = 12.5;
        else if (height < 90) expectedWeight = 13.0;

        var ratio = (weight / expectedWeight) * 100;
        var nutStatus = 'สมส่วน';
        if (ratio < 80) nutStatus = 'ผอม';
        else if (ratio < 90) nutStatus = 'ค่อนข้างผอม';
        else if (ratio <= 110) nutStatus = 'สมส่วน';
        else if (ratio <= 120) nutStatus = 'ท้วม';
        else if (ratio <= 130) nutStatus = 'เริ่มอ้วน';
        else nutStatus = 'อ้วน';

        // Height-for-Age
        var hStatus = 'สูงตามเกณฑ์';
        if (ageYears === 4) {
          if (height < 94) hStatus = 'เตี้ย';
          else if (height < 98) hStatus = 'ค่อนข้างเตี้ย';
          else if (height <= 109) hStatus = 'สูงตามเกณฑ์';
          else if (height <= 114) hStatus = 'ค่อนข้างสูง';
          else hStatus = 'สูง';
        } else if (ageYears === 5) {
          if (height < 100) hStatus = 'เตี้ย';
          else if (height < 104) hStatus = 'ค่อนข้างเตี้ย';
          else if (height <= 117) hStatus = 'สูงตามเกณฑ์';
          else if (height <= 122) hStatus = 'ค่อนข้างสูง';
          else hStatus = 'สูง';
        } else {
          // อายุ 3 ปี
          if (height < 88) hStatus = 'เตี้ย';
          else if (height < 91) hStatus = 'ค่อนข้างเตี้ย';
          else if (height <= 100) hStatus = 'สูงตามเกณฑ์';
          else if (height <= 104) hStatus = 'ค่อนข้างสูง';
          else hStatus = 'สูง';
        }

        // Weight-for-Age
        var wStatus = 'น้ำหนักตามเกณฑ์';
        if (ageYears === 4) {
          if (weight < 13.5) wStatus = 'น้ำหนักน้อยกว่าเกณฑ์';
          else if (weight < 14.8) wStatus = 'ค่อนข้างน้อย';
          else if (weight <= 19.5) wStatus = 'น้ำหนักตามเกณฑ์';
          else if (weight <= 21.5) wStatus = 'ค่อนข้างมาก';
          else wStatus = 'น้ำหนักเกินเกณฑ์';
        } else if (ageYears === 5) {
          if (weight < 15.5) wStatus = 'น้ำหนักน้อยกว่าเกณฑ์';
          else if (weight < 17.0) wStatus = 'ค่อนข้างน้อย';
          else if (weight <= 23.0) wStatus = 'น้ำหนักตามเกณฑ์';
          else if (weight <= 25.5) wStatus = 'ค่อนข้างมาก';
          else wStatus = 'น้ำหนักเกินเกณฑ์';
        } else {
          // อายุ 3 ปี
          if (weight < 11.5) wStatus = 'น้ำหนักน้อยกว่าเกณฑ์';
          else if (weight < 12.8) wStatus = 'ค่อนข้างน้อย';
          else if (weight <= 16.5) wStatus = 'น้ำหนักตามเกณฑ์';
          else if (weight <= 18.0) wStatus = 'ค่อนข้างมาก';
          else wStatus = 'น้ำหนักเกินเกณฑ์';
        }

        nutritionEl.textContent = nutStatus;
        heightEl.textContent = hStatus;
        weightEl.textContent = wStatus;
      }

      // ========================================================
      // AUTOSAVE & BACKGROUND SYNC ENGINE (High Performance Queue)
      // ========================================================
      function triggerAutosave(customDelay) {
        if (state.isLoadingAssessment) return;
        saveDraftToStorage();
        updateSyncStatus('saving');

        // Adaptive Debounce: สำหรับคลิกคะแนน/เปลี่ยนดรอปดาวน์ 600ms, สำหรับพิมพ์ข้อความ 1,000ms
        var delay = (typeof customDelay === 'number') ? customDelay : 600;

        if (state.cloudSyncTimer) clearTimeout(state.cloudSyncTimer);
        state.cloudSyncTimer = setTimeout(function () {
          syncToGoogleSheets();
        }, delay);
      }

      function saveDraftToStorage() {
        try {
          var indicators = {};
          var selects = document.querySelectorAll('#sita-wall-curriculum-container select');
          for (var i = 0; i < selects.length; i++) {
            indicators[selects[i].id] = selects[i].value;
          }
          var roundVal = document.getElementById('sita-wall-select-round') ? document.getElementById('sita-wall-select-round').value : 'ครั้งที่ 1';
          var draft = {
            level: state.currentLevel,
            evalRound: roundVal,
            studentId: document.getElementById('sita-wall-input-student-id').value,
            studentName: document.getElementById('sita-wall-input-student-name').value,
            classroom: document.getElementById('sita-wall-input-classroom').value,
            gender: document.getElementById('sita-wall-select-gender').value,
            assessmentDate: document.getElementById('sita-wall-input-date').value,
            termYear: document.getElementById('sita-wall-select-term').value,
            weight: document.getElementById('sita-wall-input-weight').value,
            height: document.getElementById('sita-wall-input-height').value,
            remarks: document.getElementById('sita-wall-textarea-remarks').value,
            indicators: indicators,
            savedTimestamp: new Date().getTime(),
            savedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          };
          localStorage.setItem('SITA_AUTOSAVE_DRAFT', JSON.stringify(draft));
        } catch (e) {
          console.warn('Autosave localStorage error:', e);
        }
      }

      function syncToGoogleSheets() {
        if (state.isLoadingAssessment) return;

        // Sequential In-Flight Queue: หากมีคำขอกำลังส่งอยู่ ให้ตั้งธงรอไว้ แล้วส่งข้อมูลล่าสุดทันทีที่เสร็จ
        if (state.isSyncing) {
          state.hasPendingSync = true;
          return;
        }

        var studentId = preserveZero(document.getElementById('sita-wall-input-student-id').value);
        var studentName = preserveZero(document.getElementById('sita-wall-input-student-name').value);
        if (!studentId || !studentName) {
          updateSyncStatus('idle');
          return;
        }

        state.isSyncing = true;
        state.hasPendingSync = false;
        updateSyncStatus('saving');

        var roundVal = document.getElementById('sita-wall-select-round') ? preserveZero(document.getElementById('sita-wall-select-round').value) : 'ครั้งที่ 1';
        var classroom = preserveZero(document.getElementById('sita-wall-input-classroom').value);
        var gender = preserveZero(document.getElementById('sita-wall-select-gender').value);
        var assessmentDate = preserveZero(document.getElementById('sita-wall-input-date').value);
        var termYear = preserveZero(document.getElementById('sita-wall-select-term').value);
        var weight = preserveZero(document.getElementById('sita-wall-input-weight').value);
        var height = preserveZero(document.getElementById('sita-wall-input-height').value);
        var remarks = preserveZero(document.getElementById('sita-wall-textarea-remarks').value);

        var indicators = {};
        var selects = document.querySelectorAll('#sita-wall-curriculum-container select');
        for (var i = 0; i < selects.length; i++) {
          indicators[selects[i].id] = selects[i].value;
        }

        var record = {
          recordId: state.currentRecordId || '',
          level: state.currentLevel,
          evalRound: roundVal,
          studentId: studentId,
          fullName: studentName,
          classroom: classroom,
          gender: gender,
          assessmentDate: assessmentDate,
          termYear: termYear,
          weight: weight,
          height: height,
          indicators: indicators,
          remarks: remarks
        };

        google.script.run
          .withSuccessHandler(function (res) {
            state.isSyncing = false;
            if (res && res.success) {
              if (res.savedRecordId) {
                state.currentRecordId = res.savedRecordId;
              }
              var timeStr = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              updateSyncStatus('success', timeStr);
              var sheetLabel = res.partitionUsed ? ('ชีต ' + res.partitionUsed) : 'ฐานข้อมูล';
              var now = Date.now();
              if (!state.lastSyncToastTime || (now - state.lastSyncToastTime) > 15000) {
                state.lastSyncToastTime = now;
                showToast('บันทึกสำเร็จ', 'บันทึกข้อมูลลง' + sheetLabel + ' เรียบร้อยแล้ว (' + timeStr + ')', 'success', 2500);
              }
            }

            // ถ้ามีข้อมูลใหม่ระหว่างรอส่ง ให้ส่ง Snapshot ล่าสุดทันทีแบบ 0ms
            if (state.hasPendingSync) {
              state.hasPendingSync = false;
              syncToGoogleSheets();
            }
          })
          .withFailureHandler(function (err) {
            state.isSyncing = false;
            handleApiFailure(err, 'บันทึกข้อมูลลง ฐานข้อมูลกลาง ไม่สำเร็จ');
            updateSyncStatus('idle');

            if (state.hasPendingSync) {
              state.hasPendingSync = false;
              syncToGoogleSheets();
            }
          })
          .apiSaveAssessmentBatch([record]);
      }

      function restoreDraftFromStorage() {
        try {
          var saved = localStorage.getItem('SITA_AUTOSAVE_DRAFT');
          if (!saved) return;
          var draft = JSON.parse(saved);
          if (!draft) return;

          // ล้าง Draft ที่เก่าเกิน 12 ชั่วโมงเพื่อป้องกันข้อมูลค้างข้ามวัน
          if (draft.savedTimestamp && (new Date().getTime() - draft.savedTimestamp) > (12 * 60 * 60 * 1000)) {
            clearDraftStorage();
            return;
          }

          if (draft.level && draft.level !== state.currentLevel) {
            switchLevel(draft.level);
          }
          if (draft.evalRound && document.getElementById('sita-wall-select-round')) {
            document.getElementById('sita-wall-select-round').value = draft.evalRound;
          }
          if (draft.studentId) document.getElementById('sita-wall-input-student-id').value = draft.studentId;
          if (draft.studentName) document.getElementById('sita-wall-input-student-name').value = draft.studentName;
          if (draft.classroom) document.getElementById('sita-wall-input-classroom').value = draft.classroom;
          if (draft.gender) document.getElementById('sita-wall-select-gender').value = draft.gender;
          if (draft.assessmentDate) {
            var dVal = draft.assessmentDate;
            if (/^\d{4}-\d{2}-\d{2}$/.test(dVal)) {
              var parts = dVal.split('-');
              dVal = parts[2] + '/' + parts[1] + '/' + (parseInt(parts[0], 10) + 543);
            }
            document.getElementById('sita-wall-input-date').value = dVal;
          }
          if (draft.termYear) document.getElementById('sita-wall-select-term').value = draft.termYear;
          if (draft.weight) document.getElementById('sita-wall-input-weight').value = draft.weight;
          if (draft.height) document.getElementById('sita-wall-input-height').value = draft.height;
          if (draft.remarks) document.getElementById('sita-wall-textarea-remarks').value = draft.remarks;

          if (draft.indicators) {
            for (var id in draft.indicators) {
              var el = document.getElementById(id);
              if (el) {
                el.value = draft.indicators[id];
                applySelectScoreColor(el);
              }
            }
          }

          updateGrowthEvaluation();

          if (draft.savedAt) {
            updateSyncStatus('success', draft.savedAt);
          }

          // ตรวจสอบและดึงข้อมูลการประเมินเดิมจากเซิร์ฟเวอร์ หากมีนักเรียนใน draft เพื่อความถูกต้อง
          if (draft.studentId) {
            checkAndLoadExistingAssessment(draft.studentId);
          }
        } catch (e) {
          console.warn('Restore draft error:', e);
        }
      }

      function clearDraftStorage() {
        try {
          localStorage.removeItem('SITA_AUTOSAVE_DRAFT');
          updateSyncStatus('idle');
        } catch (e) {}
      }

      // Quick Set All 3
      function setAllScoresTo3() {
        var selects = document.querySelectorAll('#sita-wall-curriculum-container select');
        for (var i = 0; i < selects.length; i++) {
          selects[i].value = '3';
          applySelectScoreColor(selects[i]);
        }
        triggerAutosave(600);
        showToast('ตั้งค่าสำเร็จ', 'เลือกคะแนน 3 (ดี) ทุกรายการประเมินเรียบร้อยแล้ว', 'info', 2500);
      }

      // Load Assessment History (รองรับกรองปีการศึกษา กรองห้องเรียน และดูรายงาน PDF A4)
      function loadAssessmentHistory() {
        var filterStudentId = preserveZero(document.getElementById('sita-wall-filter-history-student').value);
        var filterYear = preserveZero(document.getElementById('sita-wall-filter-history-year').value);
        var filterClassroom = preserveZero(document.getElementById('sita-wall-filter-history-classroom').value);
        var tbody = document.getElementById('sita-wall-history-tbody');
        tbody.innerHTML = '<tr><td colspan="12" style="text-align: center;"><i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดข้อมูลประวัติ...</td></tr>';

        google.script.run
          .withSuccessHandler(function (res) {
            if (!res || !res.records || res.records.length === 0) {
              tbody.innerHTML = '<tr><td colspan="12" style="text-align: center; color: var(--sita-text-muted);">ไม่พบประวัติการบันทึกพัฒนาการ</td></tr>';
              document.getElementById('sita-wall-history-page-info').textContent = 'หน้า 1 / 1 (0 รายการ)';
              return;
            }

            // Populate Academic Year Filter from all discovered year partitions
            if (res.years && res.years.length > 0) {
              var selectYear = document.getElementById('sita-wall-filter-history-year');
              var currentYearVal = selectYear.value;
              var existingOpts = {};
              for (var o = 0; o < selectYear.options.length; o++) {
                existingOpts[selectYear.options[o].value] = true;
              }
              for (var y = 0; y < res.years.length; y++) {
                var yVal = String(res.years[y]);
                if (!existingOpts[yVal]) {
                  var opt = document.createElement('option');
                  opt.value = yVal;
                  opt.textContent = 'ปีการศึกษา ' + yVal;
                  selectYear.appendChild(opt);
                  existingOpts[yVal] = true;
                }
              }
              selectYear.value = currentYearVal;
            }

            // Populate Classroom Filter from discovered classrooms
            if (res.classrooms && res.classrooms.length > 0) {
              var selectClassroom = document.getElementById('sita-wall-filter-history-classroom');
              var currentClassVal = selectClassroom.value;
              var existingClassOpts = {};
              for (var c = 0; c < selectClassroom.options.length; c++) {
                existingClassOpts[selectClassroom.options[c].value] = true;
              }
              for (var k = 0; k < res.classrooms.length; k++) {
                var cVal = String(res.classrooms[k]);
                if (cVal && !existingClassOpts[cVal]) {
                  var optC = document.createElement('option');
                  optC.value = cVal;
                  optC.textContent = 'ห้อง ' + cVal;
                  selectClassroom.appendChild(optC);
                  existingClassOpts[cVal] = true;
                }
              }
              selectClassroom.value = currentClassVal;
            }

            state.historyPage = res.page;
            state.historyTotalPages = res.totalPages;
            document.getElementById('sita-wall-history-page-info').textContent = 'หน้า ' + res.page + ' / ' + res.totalPages + ' (ทั้งหมด ' + res.total + ' รายการ)';

            tbody.innerHTML = '';
            for (var i = 0; i < res.records.length; i++) {
              var rec = res.records[i];
              var tr = document.createElement('tr');

              var badgeClass = 'sita-wall-badge-success';
              if (rec.summary.indexOf('1') !== -1) badgeClass = 'sita-wall-badge-danger';
              else if (rec.summary.indexOf('2') !== -1) badgeClass = 'sita-wall-badge-warning';

              var allIdsStr = (rec.allRecordIds && rec.allRecordIds.length) ? rec.allRecordIds.join(',') : rec.recordId;

              tr.innerHTML = [
                '<td data-label="รหัสบันทึก">' + escapeHtml(rec.recordId) + '</td>',
                '<td data-label="รหัสนักเรียน"><strong>' + escapeHtml(rec.studentId) + '</strong></td>',
                '<td data-label="ชื่อ-นามสกุล">' + escapeHtml(rec.fullName) + '</td>',
                '<td data-label="ชั้น">' + escapeHtml(rec.classroom) + '</td>',
                '<td data-label="เพศ">' + escapeHtml(rec.gender) + '</td>',
                '<td data-label="วันที่">' + escapeHtml(rec.assessmentDate) + '</td>',
                '<td data-label="เทอม"><span class="sita-wall-badge sita-wall-badge-success" style="font-size: 11px; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> ' + escapeHtml(rec.termYear) + '</span></td>',
                '<td data-label="น้ำหนัก/ส่วนสูง">' + (rec.weight && rec.weight !== '-' ? escapeHtml(rec.weight) + ' กก. / ' + escapeHtml(rec.height) + ' ซม.' : '-') + '</td>',
                '<td data-label="ภาวะโภชนาการ">' + escapeHtml(rec.nutritionStatus) + '</td>',
                '<td data-label="คะแนนรวม"><strong>' + escapeHtml(rec.grandTotal) + '</strong></td>',
                '<td data-label="ผลสรุป"><span class="sita-wall-badge ' + badgeClass + '" title="' + escapeHtml(rec.developmentConclusion || '') + '">' + escapeHtml(rec.summary) + '</span>' +
                  (rec.developmentConclusion ? ' <span style="font-size: 11.5px; color: #475569; margin-left: 5px;">(' + escapeHtml(rec.developmentConclusion) + ')</span>' : '') + '</td>',
                '<td data-label="รายงาน / จัดการ" style="white-space: nowrap; display: flex; gap: 6px; justify-content: flex-end;">' +
                  '<button type="button" class="sita-wall-btn sita-wall-btn-secondary sita-wall-btn-sm" data-edit-id="' + escapeHtml(rec.recordId) + '" title="แก้ไข / โหลดข้อมูลเดิม"><i class="fa-solid fa-pen-to-square"></i> แก้ไข</button>' +
                  '<button type="button" class="sita-wall-btn sita-wall-btn-search sita-wall-btn-sm" data-pdf-id="' + escapeHtml(rec.recordId) + '" title="ดูรายงาน PDF สรุป 3 ครั้ง (A4)"><i class="fa-solid fa-file-pdf"></i> รายงาน A4</button>' +
                  '<button type="button" class="sita-wall-btn sita-wall-btn-danger sita-wall-btn-sm" data-id="' + escapeHtml(rec.recordId) + '" data-all-ids="' + escapeHtml(allIdsStr) + '" title="ลบรายการประเมินทั้ง 3 ครั้ง"><i class="fa-solid fa-trash-can"></i> ลบ</button>' +
                '</td>'
              ].join('');

              var editBtn = tr.querySelector('button[data-edit-id]');
              editBtn.addEventListener('click', function () {
                var rId = this.getAttribute('data-edit-id');
                loadRecordIntoForm(rId);
              });

              var pdfBtn = tr.querySelector('button[data-pdf-id]');
              pdfBtn.addEventListener('click', function () {
                var rId = this.getAttribute('data-pdf-id');
                openPdfReport(rId);
              });

              var delBtn = tr.querySelector('button[data-id]');
              delBtn.addEventListener('click', function () {
                var recordId = this.getAttribute('data-id');
                var allIds = this.getAttribute('data-all-ids') || recordId;
                deleteAssessment(recordId, allIds);
              });

              tbody.appendChild(tr);
            }
          })
          .withFailureHandler(function (err) {
            tbody.innerHTML = '<tr><td colspan="12" style="text-align: center; color: var(--sita-danger);">โหลดข้อมูลไม่สำเร็จ: ' + err.message + '</td></tr>';
            showToast('ข้อผิดพลาด', 'ไม่สามารถโหลดประวัติได้', 'error', 4000);
          })
          .apiGetAssessmentHistory(filterStudentId, filterYear, state.historyPage, 15, filterClassroom);
      }

      // โหลดข้อมูลผลการประเมินเดิมกลับเข้าสู่ฟอร์มเพื่อแก้ไข
      function loadRecordIntoForm(recordId) {
        if (!recordId) return;
        if (state.cloudSyncTimer) {
          clearTimeout(state.cloudSyncTimer);
          state.cloudSyncTimer = null;
        }
        state.isLoadingAssessment = true;

        google.script.run
          .withSuccessHandler(function (detail) {
            if (!detail) {
              showToast('ไม่พบข้อมูล', 'ไม่พบรายละเอียดการประเมินรหัส ' + recordId, 'warning', 3000);
              state.isLoadingAssessment = false;
              return;
            }

            state.currentRecordId = detail.recordId;
            var idInput = document.getElementById('sita-wall-input-student-id');
            var nameInput = document.getElementById('sita-wall-input-student-name');
            var classInput = document.getElementById('sita-wall-input-classroom');
            var genderSelect = document.getElementById('sita-wall-select-gender');
            var dateInput = document.getElementById('sita-wall-input-date');
            var weightInput = document.getElementById('sita-wall-input-weight');
            var heightInput = document.getElementById('sita-wall-input-height');
            var remarksInput = document.getElementById('sita-wall-textarea-remarks');

            if (idInput) idInput.value = detail.studentId || '';
            if (nameInput) nameInput.value = detail.fullName || '';
            if (classInput) classInput.value = detail.classroom || '';
            if (genderSelect) genderSelect.value = normalizeClientGender(detail.gender, detail.fullName);

            if (dateInput && detail.assessmentDate) {
              var dVal = detail.assessmentDate;
              if (/^\d{4}-\d{2}-\d{2}$/.test(dVal)) {
                var parts = dVal.split('-');
                dVal = parts[2] + '/' + parts[1] + '/' + (parseInt(parts[0], 10) + 543);
              }
              dateInput.value = dVal;
            }
            if (weightInput) weightInput.value = detail.weight || '';
            if (heightInput) heightInput.value = detail.height || '';
            if (remarksInput) remarksInput.value = (detail.remarks && detail.remarks !== '-') ? detail.remarks : '';

            // ตรวจสอบเทอมและรอบ
            if (detail.termYear) {
              var termVal = detail.termYear;
              var roundMatch = termVal.match(/ครั้งที่\s*(\d+)/);
              if (roundMatch && document.getElementById('sita-wall-select-round')) {
                document.getElementById('sita-wall-select-round').value = 'ครั้งที่ ' + roundMatch[1];
              }
              var rawTermMatch = termVal.match(/([12]\/\d{4})/);
              if (rawTermMatch && document.getElementById('sita-wall-select-term')) {
                document.getElementById('sita-wall-select-term').value = rawTermMatch[1];
              }
            }

            // ระบุระดับชั้น
            var targetLevel = 'k1';
            var cls = (detail.classroom || '').toLowerCase();
            if (cls.indexOf('อ.3') !== -1 || cls.indexOf('อนุบาล 3') !== -1 || cls.indexOf('k3') !== -1 || /(?:^|[^\d])3\//.test(cls)) {
              targetLevel = 'k3';
            } else if (cls.indexOf('อ.2') !== -1 || cls.indexOf('อนุบาล 2') !== -1 || cls.indexOf('k2') !== -1 || /(?:^|[^\d])2\//.test(cls)) {
              targetLevel = 'k2';
            } else if (cls.indexOf('อ.1') !== -1 || cls.indexOf('อนุบาล 1') !== -1 || cls.indexOf('k1') !== -1 || /(?:^|[^\d])1\//.test(cls)) {
              targetLevel = 'k1';
            }

            switchTab(targetLevel);

            // เติมคะแนนตัวบ่งชี้ครบทุกข้อ
            if (detail.indicators) {
              var curriculum = getCurriculumStructure(targetLevel);
              for (var d = 0; d < curriculum.length; d++) {
                var dom = curriculum[d];
                for (var st = 0; st < dom.standards.length; st++) {
                  var std = dom.standards[st];
                  for (var ind = 0; ind < std.indicators.length; ind++) {
                    var cInd = std.indicators[ind];
                    var score = '3';
                    if (detail.indicators[cInd.id] !== undefined && detail.indicators[cInd.id] !== '') {
                      score = detail.indicators[cInd.id];
                    } else if (detail.indicators[cInd.title] !== undefined && detail.indicators[cInd.title] !== '') {
                      score = detail.indicators[cInd.title];
                    } else {
                      for (var k in detail.indicators) {
                        if (k === cInd.id || k === cInd.code || k.indexOf(cInd.code + ' ') === 0 || k.indexOf(cInd.code + '.') === 0 || (cInd.title && k.indexOf(cInd.title) !== -1)) {
                          score = detail.indicators[k];
                          break;
                        }
                      }
                    }
                    var sel = document.getElementById(cInd.id);
                    if (sel) {
                      sel.value = score;
                      applySelectScoreColor(sel);
                    }
                  }
                }
              }
            }

            updateGrowthEvaluation();
            state.isLoadingAssessment = false;
            showToast('พร้อมแก้ไข', 'โหลดข้อมูลของ ' + detail.fullName + ' เรียบร้อยแล้ว', 'success', 3000);
          })
          .withFailureHandler(function (err) {
            state.isLoadingAssessment = false;
            showToast('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลได้: ' + err.message, 'error', 4000);
          })
          .apiGetAssessmentDetail(recordId);
      }

      // Delete Assessment
      function deleteAssessment(recordId, allIdsStr) {
        if (!confirm('ยืนยันการลบผลการประเมิน?\n(ระบบจะลบข้อมูลทั้ง 3 ครั้งออกจาก ฐานข้อมูลกลาง ทันที)')) {
          return;
        }

        google.script.run
          .withSuccessHandler(function (res) {
            if (res && res.success) {
              if (state.currentRecordId === recordId) {
                state.currentRecordId = null;
              }
              showToast('ลบสำเร็จ', res.message, 'success', 4000);
              loadAssessmentHistory();
            } else {
              showToast('เกิดข้อผิดพลาด', (res ? res.message : 'ลบไม่สำเร็จ'), 'error', 4000);
            }
          })
          .withFailureHandler(function (err) {
            showToast('ข้อผิดพลาด', err.message || 'ไม่สามารถลบรายการได้', 'error', 4000);
          })
          .apiDeleteAssessment(recordId, allIdsStr);
      }

      // ========================================================
      // PDF REPORT VIEWER ENGINE (A4 Landscape / Portrait 1cm)
      // ========================================================
      function openPdfReport(recordId) {
        var modal = document.getElementById('sita-wall-modal-pdf');
        var paper = document.getElementById('sita-wall-pdf-paper');
        if (!modal || !paper) return;

        paper.innerHTML = '<div style="text-align:center; padding: 60px 0; color: var(--sita-text-muted);"><i class="fa-solid fa-spinner fa-spin fa-3x" style="color: var(--sita-primary);"></i><p style="margin-top: 14px; font-size: 15px;">กำลังเตรียมรายงาน PDF สำหรับ ' + recordId + '...</p></div>';
        modal.style.display = 'flex';

        google.script.run
          .withSuccessHandler(function (detail) {
            if (!detail) {
              paper.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 40px;">ไม่พบข้อมูลสำหรับรหัสบันทึก ' + recordId + '</div>';
              return;
            }
            state.currentReportData = detail;
            state.currentReportClassroomList = null;
            updateReportModeButtons();
            renderPdfReport();
          })
          .withFailureHandler(function (err) {
            paper.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 40px;">โหลดข้อมูลรายงานไม่สำเร็จ: ' + err.message + '</div>';
          })
          .apiGetAssessmentDetail(recordId);
      }

      function openClassroomPdfReport() {
        var classroom = document.getElementById('sita-wall-filter-history-classroom').value;
        var academicYear = document.getElementById('sita-wall-filter-history-year').value;
        if (!classroom) {
          showToast('กรุณาเลือกห้องเรียน', 'กรุณาเลือกระดับชั้น/ห้องเรียนที่ต้องการพิมพ์รายงานรายห้อง', 'warning', 3500);
          return;
        }

        var modal = document.getElementById('sita-wall-modal-pdf');
        var paper = document.getElementById('sita-wall-pdf-paper');
        if (!modal || !paper) return;

        paper.innerHTML = '<div style="text-align:center; padding: 60px 0; color: var(--sita-text-muted);"><i class="fa-solid fa-spinner fa-spin fa-3x" style="color: var(--sita-primary);"></i><p style="margin-top: 14px; font-size: 15px;">กำลังเตรียมรายงาน PDF ทั้งห้องเรียน ' + classroom + '...</p></div>';
        modal.style.display = 'flex';

        google.script.run
          .withSuccessHandler(function (res) {
            if (!res || !res.success || !res.students || res.students.length === 0) {
              paper.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 40px;">ไม่พบข้อมูลผลการประเมินสำหรับห้อง ' + classroom + '</div>';
              return;
            }

            state.currentReportData = null;
            state.currentReportClassroomList = res.students;
            updateReportModeButtons();
            renderPdfReport();
            var count = res.students.length;
            var modeDesc = (state.reportMode === 'booklet') ? 'คนละ 3 หน้าสมุดรายงาน' : 'คนละ 1 หน้า A4';
            showToast('โหลดข้อมูลสำเร็จ', 'พร้อมพิมพ์รายงานห้อง ' + classroom + ' (' + count + ' คน ' + modeDesc + ')', 'success', 3500);
          })
          .withFailureHandler(function (err) {
            paper.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 40px;">โหลดข้อมูลรายงานห้องไม่สำเร็จ: ' + err.message + '</div>';
            showToast('เกิดข้อผิดพลาด', err.message || 'โหลดข้อมูลไม่สำเร็จ', 'error', 4000);
          })
          .apiGetClassroomAssessments(classroom, academicYear);
      }

      function closePdfReport() {
        var modal = document.getElementById('sita-wall-modal-pdf');
        if (modal) modal.style.display = 'none';
      }

      function printPdfReport() {
        window.print();
      }

      function switchReportMode(mode) {
        state.reportMode = mode;
        updateReportModeButtons();
        renderPdfReport();
      }

      function updateReportModeButtons() {
        var btnBooklet = document.getElementById('sita-wall-btn-mode-booklet');
        var btnSummary = document.getElementById('sita-wall-btn-mode-summary');
        if (!btnBooklet || !btnSummary) return;

        if (state.reportMode === 'booklet') {
          btnBooklet.style.background = '#1e3a8a';
          btnBooklet.style.color = '#ffffff';
          btnSummary.style.background = '#f1f5f9';
          btnSummary.style.color = '#334155';
        } else {
          btnSummary.style.background = '#1e3a8a';
          btnSummary.style.color = '#ffffff';
          btnBooklet.style.background = '#f1f5f9';
          btnBooklet.style.color = '#334155';
        }
      }

      function toThaiDigits(str) {
        if (str === null || str === undefined) return '';
        var thaiDigits = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
        return String(str).replace(/[0-9]/g, function (d) {
          return thaiDigits[parseInt(d, 10)];
        });
      }

      function renderPdfReport(detail) {
        var paper = document.getElementById('sita-wall-pdf-paper');
        if (!paper) return;

        if (detail) {
          state.currentReportData = detail;
          state.currentReportClassroomList = null;
        }

        var mode = state.reportMode || 'booklet';
        if (state.currentReportData) {
          paper.innerHTML = (mode === 'booklet') ? renderStudentBooklet(state.currentReportData) : renderSingleStudentA4(state.currentReportData);
        } else if (state.currentReportClassroomList && state.currentReportClassroomList.length > 0) {
          var pages = [];
          for (var i = 0; i < state.currentReportClassroomList.length; i++) {
            var st = state.currentReportClassroomList[i];
            pages.push(mode === 'booklet' ? renderStudentBooklet(st) : renderSingleStudentA4(st));
          }
          paper.innerHTML = pages.join('');
        }
      }

      function renderStudentBooklet(detail) {
        var rounds = detail.rounds || {};
        if (Object.keys(rounds).length === 0) {
          var rNum = '1';
          var m = (detail.termYear || '').match(/ครั้งที่\s*(\d+)/);
          if (m) rNum = m[1];
          rounds[rNum] = {
            recordId: detail.recordId,
            assessmentDate: detail.assessmentDate,
            termYear: detail.termYear,
            indicators: detail.indicators || {}
          };
        }

        var reportLevel = 'k1';
        var cls = (detail.classroom || '').toLowerCase();
        if (cls.indexOf('อ.3') !== -1 || cls.indexOf('อนุบาล 3') !== -1 || cls.indexOf('อนุบาลปีที่ 3') !== -1 || cls.indexOf('k3') !== -1 || /(?:^|[^\d])3\//.test(cls)) {
          reportLevel = 'k3';
        } else if (cls.indexOf('อ.2') !== -1 || cls.indexOf('อนุบาล 2') !== -1 || cls.indexOf('อนุบาลปีที่ 2') !== -1 || cls.indexOf('k2') !== -1 || /(?:^|[^\d])2\//.test(cls)) {
          reportLevel = 'k2';
        }

        var reportCurriculum = getCurriculumStructure(reportLevel);

        var fullN = (detail.fullName || '').trim();
        var nameParts = fullN.split(/\s+/);
        var firstName = nameParts[0] || '';
        var lastName = nameParts.slice(1).join(' ') || '';

        var levelNumThai = (reportLevel === 'k1') ? '๑' : ((reportLevel === 'k2') ? '๒' : '๓');

        var clsThai = toThaiDigits(detail.classroom || '');
        clsThai = clsThai.replace(/อ\./g, '').replace(/อนุบาล\s*/g, '').replace(/ปีที่\s*/g, '').trim();
        if (!clsThai) clsThai = levelNumThai + '/๑';
        else if (clsThai.indexOf('/') === -1 && clsThai.indexOf(levelNumThai) === -1) {
          clsThai = levelNumThai + '/' + clsThai;
        }

        var acadYear = '';
        var tYearStr = detail.termYear || '';
        var yMatch = tYearStr.match(/\d{4}/);
        if (yMatch) acadYear = yMatch[0];
        else acadYear = String(new Date().getFullYear() + 543);
        var acadYearThai = toThaiDigits(acadYear);

        var teacherName = 'นางสาวปาหนัน โอตเกต';
        if (reportLevel === 'k2') {
          teacherName = 'นางสาวรุ่งอรุณ คำบุดดา';
        } else if (reportLevel === 'k3') {
          teacherName = '.....................................................';
        }

        function getSemesterScoreDisplay(semNum, ind) {
          function getFromIndMap(indMap) {
            if (!indMap) return null;
            if (indMap[ind.id] !== undefined && indMap[ind.id] !== '') return String(indMap[ind.id]);
            for (var k in indMap) {
              if (k === ind.code || k.indexOf(ind.code + ' ') === 0 || k.indexOf(ind.code + '.') === 0) {
                return String(indMap[k]);
              }
            }
            return null;
          }

          var sc = null;
          if (semNum === 1) {
            if (rounds['2'] && rounds['2'].indicators && getFromIndMap(rounds['2'].indicators) !== null) {
              sc = getFromIndMap(rounds['2'].indicators);
            } else if (rounds['1'] && rounds['1'].indicators && getFromIndMap(rounds['1'].indicators) !== null) {
              sc = getFromIndMap(rounds['1'].indicators);
            } else if (detail.indicators && (!detail.termYear || detail.termYear.indexOf('1/') !== -1 || detail.termYear.indexOf('ครั้งที่ 1') !== -1 || detail.termYear.indexOf('ครั้งที่ 2') !== -1)) {
              sc = getFromIndMap(detail.indicators);
            }
          } else if (semNum === 2) {
            if (rounds['3'] && rounds['3'].indicators && getFromIndMap(rounds['3'].indicators) !== null) {
              sc = getFromIndMap(rounds['3'].indicators);
            } else if (detail.indicators && detail.termYear && (detail.termYear.indexOf('2/') !== -1 || detail.termYear.indexOf('ครั้งที่ 3') !== -1)) {
              sc = getFromIndMap(detail.indicators);
            }
          }

          if (sc === null || sc === undefined || sc === '') return '';
          return toThaiDigits(sc);
        }

        function renderBookletRow(cInd) {
          var s1 = getSemesterScoreDisplay(1, cInd);
          var s2 = getSemesterScoreDisplay(2, cInd);
          var descHtml = '';
          if (cInd.desc) {
            descHtml = '<div style="font-size: 11px; color: #1e293b; font-weight: normal; margin-top: 2px; padding-left: 12px; line-height: 1.35;">' + escapeHtml(cInd.desc) + '</div>';
          }
          return '<tr>' +
            '<td style="padding: 4px 6px;">' +
              '<strong>' + escapeHtml(cInd.code) + ' ' + escapeHtml(cInd.title) + '</strong>' +
              descHtml +
            '</td>' +
            '<td style="text-align: center; font-weight: bold; font-size: 13.5px; vertical-align: middle;">' + s1 + '</td>' +
            '<td style="text-align: center; font-weight: bold; font-size: 13.5px; vertical-align: middle;">' + s2 + '</td>' +
          '</tr>';
        }

        function renderTableHeader() {
          return '<thead>' +
            '<tr>' +
              '<th rowspan="2" style="width: 72%; text-align: center; vertical-align: middle; background: #ffffff; font-weight: 700;">ความสามารถของผู้เรียน</th>' +
              '<th colspan="2" style="width: 28%; text-align: center; background: #ffffff; font-weight: 700;">ผลการประเมินความสามารถ</th>' +
            '</tr>' +
            '<tr>' +
              '<th style="width: 14%; text-align: center; background: #ffffff; font-weight: 700;">ภาคเรียนที่ ๑</th>' +
              '<th style="width: 14%; text-align: center; background: #ffffff; font-weight: 700;">ภาคเรียนที่ ๒</th>' +
            '</tr>' +
          '</thead>';
        }

        var p1Html = [];
        p1Html.push('<div class="sita-wall-booklet-page">');
        p1Html.push('  <div class="sita-wall-booklet-header">');
        p1Html.push('    <div class="sita-wall-booklet-title">สมุดรายงานประจำตัวเด็ก</div>');
        p1Html.push('    <div class="sita-wall-booklet-info-row">');
        p1Html.push('      <span><strong>ชื่อ</strong> ' + escapeHtml(firstName) + '</span>');
        p1Html.push('      <span><strong>นามสกุล</strong> ' + escapeHtml(lastName) + '</span>');
        p1Html.push('      <span><strong>ชั้น</strong> อนุบาลปีที่ ' + escapeHtml(clsThai) + '</span>');
        p1Html.push('      <span><strong>ปีการศึกษา</strong> ' + escapeHtml(acadYearThai) + '</span>');
        p1Html.push('    </div>');
        p1Html.push('  </div>');
        p1Html.push('  <table class="sita-wall-booklet-table">');
        p1Html.push(renderTableHeader());
        p1Html.push('    <tbody>');
        p1Html.push('      <tr style="background: #e2e8f0; font-weight: bold;">');
        p1Html.push('        <td colspan="3" style="padding: 4px 6px;">๑. ด้านสุขภาวะทางกาย</td>');
        p1Html.push('      </tr>');
        var dom1 = reportCurriculum[0];
        if (dom1 && dom1.standards[0]) {
          for (var i = 0; i < dom1.standards[0].indicators.length; i++) {
            p1Html.push(renderBookletRow(dom1.standards[0].indicators[i]));
          }
        }
        p1Html.push('      <tr style="background: #e2e8f0; font-weight: bold;">');
        p1Html.push('        <td colspan="3" style="padding: 4px 6px;">๒. ด้านอารมณ์ จิตใจและสังคม</td>');
        p1Html.push('      </tr>');
        var dom2 = reportCurriculum[1];
        if (dom2 && dom2.standards[0]) {
          for (var j = 0; j < dom2.standards[0].indicators.length; j++) {
            p1Html.push(renderBookletRow(dom2.standards[0].indicators[j]));
          }
        }
        p1Html.push('    </tbody>');
        p1Html.push('  </table>');
        p1Html.push('</div>');

        var p2Html = [];
        p2Html.push('<div class="sita-wall-booklet-page">');
        p2Html.push('  <table class="sita-wall-booklet-table">');
        p2Html.push(renderTableHeader());
        p2Html.push('    <tbody>');
        p2Html.push('      <tr style="background: #e2e8f0; font-weight: bold;">');
        p2Html.push('        <td colspan="3" style="padding: 4px 6px;">๓. ด้านความเป็นพลเมือง และความเป็นไทย</td>');
        p2Html.push('      </tr>');
        var dom3 = reportCurriculum[2];
        if (dom3 && dom3.standards[0]) {
          for (var k = 0; k < dom3.standards[0].indicators.length; k++) {
            p2Html.push(renderBookletRow(dom3.standards[0].indicators[k]));
          }
        }
        p2Html.push('      <tr style="background: #e2e8f0; font-weight: bold;">');
        p2Html.push('        <td colspan="3" style="padding: 4px 6px;">๔. ด้านสติปัญญา</td>');
        p2Html.push('      </tr>');
        p2Html.push('      <tr style="background: #f1f5f9; font-weight: bold;">');
        p2Html.push('        <td colspan="3" style="padding: 4px 6px;">๔.๑ ภาษาและการรู้หนังสือ</td>');
        p2Html.push('      </tr>');
        var dom4 = reportCurriculum[3];
        if (dom4 && dom4.standards[0]) {
          for (var l = 0; l < dom4.standards[0].indicators.length; l++) {
            p2Html.push(renderBookletRow(dom4.standards[0].indicators[l]));
          }
        }
        p2Html.push('    </tbody>');
        p2Html.push('  </table>');
        p2Html.push('</div>');

        var p3Html = [];
        p3Html.push('<div class="sita-wall-booklet-page">');
        p3Html.push('  <table class="sita-wall-booklet-table">');
        p3Html.push(renderTableHeader());
        p3Html.push('    <tbody>');
        if (dom4 && dom4.standards.length > 1) {
          for (var stdI = 1; stdI < dom4.standards.length; stdI++) {
            var stdObj = dom4.standards[stdI];
            p3Html.push('      <tr style="background: #e2e8f0; font-weight: bold;">');
            p3Html.push('        <td colspan="3" style="padding: 4px 6px;">' + escapeHtml(stdObj.stdTitle) + '</td>');
            p3Html.push('      </tr>');
            for (var indI = 0; indI < stdObj.indicators.length; indI++) {
              p3Html.push(renderBookletRow(stdObj.indicators[indI]));
            }
          }
        }
        p3Html.push('    </tbody>');
        p3Html.push('  </table>');

        // Signatures Block matching media_1791166319180.jpg
        p3Html.push('  <div style="margin-top: 18px; font-size: 11.5px; line-height: 1.6;">');
        p3Html.push('    <div style="display: flex; justify-content: space-between; margin-bottom: 14px; text-align: center;">');
        p3Html.push('      <div style="width: 48%;">');
        p3Html.push('        <div>ลงชื่อ............................................................</div>');
        p3Html.push('        <div>(' + escapeHtml(teacherName) + ')</div>');
        p3Html.push('        <div>ครูประจำชั้น</div>');
        p3Html.push('        <div>วันที่......../............/............</div>');
        p3Html.push('      </div>');
        const _kgDirSig = (window.SitabutrAPI && typeof window.SitabutrAPI.getSignatory === 'function')
          ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง')
          : { formattedName: '(...........................................)', title: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง' };
        p3Html.push('      <div style="width: 48%;">');
        p3Html.push('        <div>ลงชื่อ............................................................</div>');
        p3Html.push('        <div>' + escapeHtml(_kgDirSig.formattedName) + '</div>');
        p3Html.push('        <div>' + escapeHtml(_kgDirSig.title || 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง') + '</div>');
        p3Html.push('        <div>วันที่......../............/............</div>');
        p3Html.push('      </div>');
        p3Html.push('    </div>');
        p3Html.push('    <div style="display: flex; justify-content: space-between; text-align: center;">');
        p3Html.push('      <div style="width: 48%;">');
        p3Html.push('        <div>ลงชื่อ............................................................</div>');
        p3Html.push('        <div>(' + escapeHtml(teacherName) + ')</div>');
        p3Html.push('        <div>ครูประจำชั้น</div>');
        p3Html.push('        <div>วันที่......../............/............</div>');
        p3Html.push('      </div>');
        p3Html.push('      <div style="width: 48%;">');
        p3Html.push('        <div>ลงชื่อ............................................................</div>');
        p3Html.push('        <div>' + escapeHtml(_kgDirSig.formattedName) + '</div>');
        p3Html.push('        <div>' + escapeHtml(_kgDirSig.title || 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง') + '</div>');
        p3Html.push('        <div>วันที่......../............/............</div>');
        p3Html.push('      </div>');
        p3Html.push('    </div>');
        p3Html.push('  </div>');
        p3Html.push('</div>');

        return p1Html.join('\n') + '\n' + p2Html.join('\n') + '\n' + p3Html.join('\n');
      }

      function renderSingleStudentA4(detail) {
        var rounds = detail.rounds || {};
        // หากไม่มี rounds ให้สร้าง fallback จาก detail เดิม
        if (Object.keys(rounds).length === 0) {
          var rNum = '1';
          var m = (detail.termYear || '').match(/ครั้งที่\s*(\d+)/);
          if (m) rNum = m[1];
          rounds[rNum] = {
            recordId: detail.recordId,
            assessmentDate: detail.assessmentDate,
            termYear: detail.termYear,
            weight: detail.weight,
            height: detail.height,
            nutritionStatus: detail.nutritionStatus,
            heightStatus: detail.heightStatus,
            indicators: detail.indicators || {},
            physicalTotal: detail.physicalTotal,
            emotionalTotal: detail.emotionalTotal,
            socialTotal: detail.socialTotal,
            cognitiveTotal: detail.cognitiveTotal,
            grandTotal: detail.grandTotal,
            summary: detail.summary,
            remarks: detail.remarks
          };
        }

        // กำหนดระดับชั้นและชื่อเล่มรายงานตามข้อมูลห้องเรียน
        var reportLevel = 'k1';
        var cls = (detail.classroom || '').toLowerCase();
        if (cls.indexOf('อ.3') !== -1 || cls.indexOf('อนุบาล 3') !== -1 || cls.indexOf('k3') !== -1) {
          reportLevel = 'k3';
        } else if (cls.indexOf('อ.2') !== -1 || cls.indexOf('อนุบาล 2') !== -1 || cls.indexOf('k2') !== -1) {
          reportLevel = 'k2';
        }

        var teacherName = 'นางสาวปาหนัน โอตเกต';
        if (reportLevel === 'k2') {
          teacherName = 'นางสาวรุ่งอรุณ คำบุดดา';
        } else if (reportLevel === 'k3') {
          teacherName = '.....................................................';
        }

        var reportCurriculum = getCurriculumStructure(reportLevel);
        var levelNumThai = (reportLevel === 'k1') ? '๑' : ((reportLevel === 'k2') ? '๒' : '๓');
        var bookTitle = 'สมุดรายงานประจำตัวเด็ก';
        var bookSub = 'แบบประเมินความสามารถของผู้เรียน ชั้นอนุบาลปีที่ ' + levelNumThai + ' โรงเรียนสีตบุตรบำรุง';

        // ฟังก์ชันดึงคะแนนของแต่ละตัวบ่งชี้ในรอบที่ระบุ
        function getScoreForRound(roundKey, ind) {
          var rData = rounds[roundKey];
          if (!rData || !rData.indicators) return null;
          var indMap = rData.indicators;
          if (indMap[ind.id] !== undefined && indMap[ind.id] !== '') return indMap[ind.id];
          for (var k in indMap) {
            if (k === ind.code || k.indexOf(ind.code + ' ') === 0 || k.indexOf(ind.code + '.') === 0) {
              return indMap[k];
            }
          }
          return '3';
        }

        var html = [];
        html.push('<div class="sita-wall-pdf-page">');

        // Header with Official School Logo & Name
        html.push('  <div class="sita-wall-pdf-header">');
        html.push('    <img class="sita-wall-pdf-logo" src="../../assets/school-logo.png" alt="โลโก้โรงเรียนสีตบุตรบำรุง">');
        html.push('    <div class="sita-wall-pdf-header-text">');
        html.push('      <h2>โรงเรียนสีตบุตรบำรุง</h2>');
        html.push('      <h3>' + bookTitle + '</h3>');
        html.push('      <p>' + bookSub + '</p>');
        html.push('    </div>');
        html.push('  </div>');

        // Student Info (2-row compact table)
        var termDisplay = detail.termYear || '';
        if (termDisplay.indexOf('ภาคเรียนที่') === -1) {
          var tMatch = termDisplay.match(/([12]\/\d{4})/);
          if (tMatch) termDisplay = 'ภาคเรียนที่ ' + tMatch[1];
        }
        termDisplay = termDisplay.replace(/\s*\(ครั้งที่\s*\d+\)/g, '');

        html.push('  <table class="sita-wall-pdf-table" style="margin-bottom: 3px;">');
        html.push('    <tr>');
        html.push('      <td style="width: 13%; font-weight: 700; background: #f8fafc;">รหัสประจำตัว:</td>');
        html.push('      <td style="width: 20%;"><strong>' + escapeHtml(detail.studentId) + '</strong></td>');
        html.push('      <td style="width: 12%; font-weight: 700; background: #f8fafc;">ชื่อ - สกุล:</td>');
        html.push('      <td style="width: 30%;"><strong>' + escapeHtml(detail.fullName) + '</strong></td>');
        html.push('      <td style="width: 10%; font-weight: 700; background: #f8fafc;">ระดับชั้น:</td>');
        html.push('      <td style="width: 15%;">' + escapeHtml(detail.classroom) + ' (' + escapeHtml(detail.gender) + ')</td>');
        html.push('    </tr>');
        html.push('    <tr>');
        html.push('      <td style="font-weight: 700; background: #f8fafc;">ภาคเรียน/ปี:</td>');
        html.push('      <td colspan="3">' + escapeHtml(termDisplay) + '</td>');
        html.push('      <td style="font-weight: 700; background: #f8fafc;">ผลรวมล่าสุด:</td>');
        html.push('      <td><strong>' + escapeHtml(detail.summary || '-') + '</strong></td>');
        html.push('    </tr>');
        html.push('  </table>');

        // 1. Physical Growth Comparison Table (3 Rounds)
        html.push('  <div class="sita-wall-pdf-section-title"><i class="fa-solid fa-heart-pulse"></i> 1. การเจริญเติบโตทางร่างกายและเกณฑ์กรมอนามัย (เปรียบเทียบ 3 ครั้ง)</div>');
        html.push('  <table class="sita-wall-pdf-table" style="margin-bottom: 3px;">');
        html.push('    <thead>');
        html.push('      <tr>');
        html.push('        <th style="width: 31%; text-align: left; padding-left: 6px;">รายการประเมินทางกายภาพ</th>');
        html.push('        <th style="width: 23%;">ครั้งที่ 1 (ต้นภาคเรียน)</th>');
        html.push('        <th style="width: 23%;">ครั้งที่ 2 (กลางภาคเรียน)</th>');
        html.push('        <th style="width: 23%;">ครั้งที่ 3 (ปลายภาคเรียน)</th>');
        html.push('      </tr>');
        html.push('    </thead>');
        html.push('    <tbody>');

        function getGrowthCell(rKey, field) {
          if (!rounds[rKey] || !rounds[rKey][field]) return '<span style="color: #94a3b8;">-</span>';
          return escapeHtml(rounds[rKey][field]);
        }

        function getWhCell(rKey) {
          if (!rounds[rKey] || (!rounds[rKey].weight && !rounds[rKey].height)) return '<span style="color: #94a3b8;">-</span>';
          var w = rounds[rKey].weight ? escapeHtml(rounds[rKey].weight) + ' กก.' : '-';
          var h = rounds[rKey].height ? escapeHtml(rounds[rKey].height) + ' ซม.' : '-';
          return w + ' / ' + h;
        }

        html.push('      <tr>');
        html.push('        <td style="padding-left: 6px; font-weight: 600;">วันที่ประเมิน</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('1', 'assessmentDate') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('2', 'assessmentDate') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('3', 'assessmentDate') + '</td>');
        html.push('      </tr>');
        html.push('      <tr>');
        html.push('        <td style="padding-left: 6px; font-weight: 600;">น้ำหนัก / ส่วนสูง</td>');
        html.push('        <td style="text-align: center; font-weight: 700;">' + getWhCell('1') + '</td>');
        html.push('        <td style="text-align: center; font-weight: 700;">' + getWhCell('2') + '</td>');
        html.push('        <td style="text-align: center; font-weight: 700;">' + getWhCell('3') + '</td>');
        html.push('      </tr>');
        html.push('      <tr>');
        html.push('        <td style="padding-left: 6px; font-weight: 600;">ภาวะโภชนาการ (น้ำหนัก/ส่วนสูง)</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('1', 'nutritionStatus') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('2', 'nutritionStatus') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('3', 'nutritionStatus') + '</td>');
        html.push('      </tr>');
        html.push('      <tr>');
        html.push('        <td style="padding-left: 6px; font-weight: 600;">การเจริญเติบโต (ส่วนสูง/อายุ)</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('1', 'heightStatus') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('2', 'heightStatus') + '</td>');
        html.push('        <td style="text-align: center;">' + getGrowthCell('3', 'heightStatus') + '</td>');
        html.push('      </tr>');
        html.push('    </tbody>');
        html.push('  </table>');

        // 2. Summary Table of 4 Domains (3 Rounds comparison)
        html.push('  <div class="sita-wall-pdf-section-title"><i class="fa-solid fa-chart-simple"></i> 2. สรุปผลการประเมินพัฒนาการ 4 ด้าน (เปรียบเทียบ 3 ครั้ง)</div>');
        html.push('  <table class="sita-wall-pdf-table" style="margin-bottom: 3px;">');
        html.push('    <thead>');
        html.push('      <tr>');
        html.push('        <th style="width: 31%; text-align: left; padding-left: 6px;">ด้านพัฒนาการ</th>');
        html.push('        <th style="width: 9%;">เต็ม</th>');
        html.push('        <th style="width: 15%;">ครั้งที่ 1</th>');
        html.push('        <th style="width: 15%;">ครั้งที่ 2</th>');
        html.push('        <th style="width: 15%;">ครั้งที่ 3</th>');
        html.push('        <th style="width: 15%;">ผลสรุปคุณภาพ</th>');
        html.push('      </tr>');
        html.push('    </thead>');
        html.push('    <tbody>');

        var domainsData = [
          { key: 'physicalTotal', name: '1. ด้านสุขภาวะทางกาย', max: 12 },
          { key: 'emotionalTotal', name: '2. ด้านอารมณ์ จิตใจและสังคม', max: 24 },
          { key: 'socialTotal', name: '3. ด้านความเป็นพลเมือง และความเป็นไทย', max: 18 },
          { key: 'cognitiveTotal', name: '4. ด้านสติปัญญา', max: 45 }
        ];

        function getDomainScore(rKey, dKey) {
          if (!rounds[rKey] || rounds[rKey][dKey] === undefined || rounds[rKey][dKey] === '') return '<span style="color:#94a3b8;">-</span>';
          var sc = parseFloat(rounds[rKey][dKey]) || 0;
          return '<strong>' + sc + '</strong>';
        }

        for (var d = 0; d < domainsData.length; d++) {
          var item = domainsData[d];
          html.push('      <tr>');
          html.push('        <td style="padding-left: 6px;">' + item.name + '</td>');
          html.push('        <td style="text-align: center;">' + item.max + '</td>');
          html.push('        <td style="text-align: center;">' + getDomainScore('1', item.key) + '</td>');
          html.push('        <td style="text-align: center;">' + getDomainScore('2', item.key) + '</td>');
          html.push('        <td style="text-align: center;">' + getDomainScore('3', item.key) + '</td>');

          // Quality level for latest available round
          var latestScore = 0;
          if (rounds['3'] && rounds['3'][item.key]) latestScore = parseFloat(rounds['3'][item.key]) || 0;
          else if (rounds['2'] && rounds['2'][item.key]) latestScore = parseFloat(rounds['2'][item.key]) || 0;
          else if (rounds['1'] && rounds['1'][item.key]) latestScore = parseFloat(rounds['1'][item.key]) || 0;

          var pct = ((latestScore / item.max) * 100).toFixed(1);
          var lvl = '3 (ดี)';
          var bCls = 'sita-badge-level-3';
          if (pct < 60) { lvl = '1 (ควรส่งเสริม)'; bCls = 'sita-badge-level-1'; }
          else if (pct < 75) { lvl = '2 (พอใช้)'; bCls = 'sita-badge-level-2'; }

          html.push('        <td style="text-align: center;"><span class="sita-wall-badge ' + bCls + '" style="display: inline-block; padding: 1px 5px; border-radius: 3px; font-size: 9.5px;">' + lvl + '</span></td>');
          html.push('      </tr>');
        }

        // Grand Total Row
        function getTotalScore(rKey) {
          if (!rounds[rKey] || !rounds[rKey].grandTotal) return '<span style="color:#94a3b8;">-</span>';
          var gt = parseFloat(rounds[rKey].grandTotal) || 0;
          var pct = ((gt / 99) * 100).toFixed(0);
          return '<strong style="color: #1e3a8a;">' + gt + '</strong> <span style="font-size: 8.5px; color: #64748b;">(' + pct + '%)</span>';
        }

        var latestSummary = detail.summary || '3 (ดี)';
        if (rounds['3'] && rounds['3'].summary) latestSummary = rounds['3'].summary;
        else if (rounds['2'] && rounds['2'].summary) latestSummary = rounds['2'].summary;
        else if (rounds['1'] && rounds['1'].summary) latestSummary = rounds['1'].summary;

        var sumBadgeCls = 'sita-badge-level-3';
        if (latestSummary.indexOf('1') !== -1) sumBadgeCls = 'sita-badge-level-1';
        else if (latestSummary.indexOf('2') !== -1) sumBadgeCls = 'sita-badge-level-2';

        html.push('      <tr style="background: #f8fafc; font-weight: 700;">');
        html.push('        <td style="padding-left: 6px;">รวมทั้งสิ้น (4 ด้าน 33 รายการประเมิน)</td>');
        html.push('        <td style="text-align: center;">99</td>');
        html.push('        <td style="text-align: center;">' + getTotalScore('1') + '</td>');
        html.push('        <td style="text-align: center;">' + getTotalScore('2') + '</td>');
        html.push('        <td style="text-align: center;">' + getTotalScore('3') + '</td>');
        html.push('        <td style="text-align: center;"><span class="sita-wall-badge ' + sumBadgeCls + '" style="display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10px;">' + escapeHtml(latestSummary) + '</span></td>');
        html.push('      </tr>');
        html.push('    </tbody>');
        html.push('  </table>');

        // 3. Compact 2-Column Matrix (33 Indicators) showing 3 Rounds
        html.push('  <div class="sita-wall-pdf-section-title">');
        html.push('    <span><i class="fa-solid fa-list-check"></i> 3. ผลการประเมินความสามารถของผู้เรียน (4 ด้าน / 33 รายการประเมิน — เปรียบเทียบ 3 ครั้ง)</span>');
        html.push('    <span style="font-size: 8.5px; font-weight: normal; color: #475569;">1 = ครั้งที่ 1 | 2 = ครั้งที่ 2 | 3 = ครั้งที่ 3</span>');
        html.push('  </div>');
        html.push('  <div class="sita-wall-pdf-matrix">');

        for (var domIdx = 0; domIdx < reportCurriculum.length; domIdx++) {
          var cDom = reportCurriculum[domIdx];
          for (var stdIdx = 0; stdIdx < cDom.standards.length; stdIdx++) {
            var cStd = cDom.standards[stdIdx];
            html.push('    <div class="sita-wall-pdf-std-card">');
            html.push('      <div class="sita-wall-pdf-std-head">');
            html.push('        <span>' + (cStd.stdTitle || cDom.domainName) + '</span>');
            html.push('      </div>');
            html.push('      <div class="sita-wall-pdf-ind-list">');

            for (var indIdx = 0; indIdx < cStd.indicators.length; indIdx++) {
              var cInd = cStd.indicators[indIdx];

              html.push('        <div class="sita-wall-pdf-ind-item">');
              html.push('          <div class="sita-wall-pdf-ind-name"><strong style="color: #1e3a8a;">' + cInd.code + '</strong> ' + escapeHtml(cInd.title));
              if (cInd.desc) {
                html.push('            <div style="font-size: 8px; color: #64748b; font-weight: normal; margin-top: 1px;">' + escapeHtml(cInd.desc) + '</div>');
              }
              html.push('          </div>');
              html.push('          <div class="sita-wall-pdf-round-scores">');

              for (var rK = 1; rK <= 3; rK++) {
                var sVal = getScoreForRound(String(rK), cInd);
                var bCls = 'sita-badge-level-3';
                var sText = '3';
                if (sVal === null) {
                  bCls = 'sita-badge-empty';
                  sText = '-';
                } else if (sVal === '2') {
                  bCls = 'sita-badge-level-2';
                  sText = '2';
                } else if (sVal === '1') {
                  bCls = 'sita-badge-level-1';
                  sText = '1';
                }
                html.push('            <span class="sita-badge-r ' + bCls + '" title="ครั้งที่ ' + rK + ': ' + sText + '">' + rK + ': ' + sText + '</span>');
              }

              html.push('          </div>');
              html.push('        </div>');
            }

            html.push('      </div>');
            html.push('    </div>');
          }
        }

        html.push('  </div>');

        // Remarks & Criteria
        var remText = (detail.remarks && detail.remarks !== '-') ? detail.remarks : '';
        if (!remText && rounds['3'] && rounds['3'].remarks && rounds['3'].remarks !== '-') remText = rounds['3'].remarks;
        if (!remText && rounds['2'] && rounds['2'].remarks && rounds['2'].remarks !== '-') remText = rounds['2'].remarks;
        if (!remText && rounds['1'] && rounds['1'].remarks && rounds['1'].remarks !== '-') remText = rounds['1'].remarks;
        if (!remText) remText = 'มีความสามารถและพัฒนาการเหมาะสมตามวัย โรงเรียนสีตบุตรบำรุง';

        html.push('  <div style="margin-top: 2px; font-size: 9px; color: #334155; display: flex; justify-content: space-between; border-top: 1px dashed #cbd5e1; padding-top: 2px;">');
        html.push('    <span><strong>ข้อสังเกต/ข้อเสนอแนะ:</strong> ' + escapeHtml(remText) + '</span>');
        html.push('    <span style="color: #64748b;"><strong>เกณฑ์คุณภาพ:</strong> 3 = ดี (75-100%), 2 = พอใช้ (60-74%), 1 = ควรส่งเสริม (&lt;60%)</span>');
        html.push('  </div>');

        // Signatures Block
        html.push('  <div class="sita-wall-pdf-signatures">');
        html.push('    <div class="sita-wall-pdf-sign-col">');
        html.push('      <div>ลงชื่อ............................................................</div>');
        html.push('      <div>(' + escapeHtml(teacherName) + ')</div>');
        html.push('      <div>ครูประจำชั้น</div>');
        html.push('      <div>วันที่ ...... เดือน ........................ พ.ศ. ..........</div>');
        html.push('    </div>');
        const _kgDirSig2 = (window.SitabutrAPI && typeof window.SitabutrAPI.getSignatory === 'function')
          ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง')
          : { formattedName: '(...........................................)', title: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง' };
        html.push('    <div class="sita-wall-pdf-sign-col">');
        html.push('      <div>ลงชื่อ............................................................</div>');
        html.push('      <div>' + escapeHtml(_kgDirSig2.formattedName) + '</div>');
        html.push('      <div>' + escapeHtml(_kgDirSig2.title || 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง') + '</div>');
        html.push('      <div>วันที่ ...... เดือน ........................ พ.ศ. ..........</div>');
        html.push('    </div>');
        html.push('  </div>');

        html.push('</div>'); // End .sita-wall-pdf-page
        return html.join('\n');
      }

      // โหลดข้อมูลนักเรียนล่วงหน้าเพื่อแคชในเครื่อง (In-Memory Client-Side Caching สำหรับ Auto-lookup ทันที 0ms)
      function loadStudents() {
        if (state.cachedStudents && state.cachedStudents.length > 0) {
          return;
        }

        google.script.run
          .withSuccessHandler(function (res) {
            if (res && res.students && res.students.length > 0) {
              state.cachedStudents = res.students;
            }
          })
          .withFailureHandler(function (err) {
            handleApiFailure(err, 'ไม่สามารถโหลดข้อมูลนักเรียนล่วงหน้าได้');
          })
          .apiGetStudents('', '', 1, 1000);
      }

      // Event Listeners Binding
      function setupEventListeners() {
        // Tab buttons (อนุบาล 1, อนุบาล 2, อนุบาล 3, ประวัติ)
        document.getElementById('sita-wall-tab-btn-k1').addEventListener('click', function () { switchTab('k1'); });
        document.getElementById('sita-wall-tab-btn-k2').addEventListener('click', function () { switchTab('k2'); });
        document.getElementById('sita-wall-tab-btn-k3').addEventListener('click', function () { switchTab('k3'); });
        document.getElementById('sita-wall-tab-btn-history').addEventListener('click', function () { switchTab('history'); });

        // Growth input listeners
        document.getElementById('sita-wall-input-weight').addEventListener('input', updateGrowthEvaluation);
        document.getElementById('sita-wall-input-height').addEventListener('input', updateGrowthEvaluation);
        document.getElementById('sita-wall-select-gender').addEventListener('change', updateGrowthEvaluation);

        // Form buttons
        document.getElementById('sita-wall-btn-set-all-3').addEventListener('click', setAllScoresTo3);

        // Autosave & Auto-lookup input listeners
        var studentIdInput = document.getElementById('sita-wall-input-student-id');
        studentIdInput.addEventListener('input', function () {
          var val = preserveZero(this.value);
          if (val) autoLookupStudent(val, false);
        });
        studentIdInput.addEventListener('change', function () {
          var val = preserveZero(this.value);
          if (val) autoLookupStudent(val, true);
        });
        studentIdInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            var val = preserveZero(this.value);
            if (val) autoLookupStudent(val, true);
          }
        });

        // Date refresh button
        var btnRefreshDate = document.getElementById('sita-wall-btn-refresh-date');
        if (btnRefreshDate) {
          btnRefreshDate.addEventListener('click', function () {
            initFormDate(true);
            triggerAutosave();
            showToast('อัปเดตเวลาแล้ว', 'ตั้งค่าวันที่ประเมินเป็น ' + document.getElementById('sita-wall-input-date').value, 'info', 2000);
          });
        }

        document.getElementById('sita-wall-input-student-name').addEventListener('input', function () { triggerAutosave(1000); });
        document.getElementById('sita-wall-input-classroom').addEventListener('input', function () { triggerAutosave(1000); });
        document.getElementById('sita-wall-select-gender').addEventListener('change', function () { triggerAutosave(600); });
        document.getElementById('sita-wall-input-date').addEventListener('change', function () { triggerAutosave(600); });
        document.getElementById('sita-wall-select-term').addEventListener('change', function () {
          if (state.cloudSyncTimer) {
            clearTimeout(state.cloudSyncTimer);
            state.cloudSyncTimer = null;
          }
          state.currentRecordId = null;
          var stuId = preserveZero(document.getElementById('sita-wall-input-student-id').value);
          if (stuId) {
            checkAndLoadExistingAssessment(stuId);
          }
        });
        document.getElementById('sita-wall-select-round').addEventListener('change', function () {
          if (state.cloudSyncTimer) {
            clearTimeout(state.cloudSyncTimer);
            state.cloudSyncTimer = null;
          }
          state.currentRecordId = null;
          var stuId = preserveZero(document.getElementById('sita-wall-input-student-id').value);
          if (stuId) {
            checkAndLoadExistingAssessment(stuId);
          }
        });
        document.getElementById('sita-wall-input-weight').addEventListener('input', function () { triggerAutosave(1000); });
        document.getElementById('sita-wall-input-height').addEventListener('input', function () { triggerAutosave(1000); });
        document.getElementById('sita-wall-textarea-remarks').addEventListener('input', function () { triggerAutosave(1000); });

        // History filters & pagination
        var filterHistStu = document.getElementById('sita-wall-filter-history-student');
        if (filterHistStu) {
          filterHistStu.addEventListener('input', function () {
            if (state.historySearchTimer) clearTimeout(state.historySearchTimer);
            state.historySearchTimer = setTimeout(function () {
              state.historyPage = 1;
              loadAssessmentHistory();
            }, 400);
          });
          filterHistStu.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              state.historyPage = 1;
              loadAssessmentHistory();
            }
          });
        }

        document.getElementById('sita-wall-filter-history-year').addEventListener('change', function () {
          state.historyPage = 1;
          loadAssessmentHistory();
        });
        document.getElementById('sita-wall-filter-history-classroom').addEventListener('change', function () {
          state.historyPage = 1;
          loadAssessmentHistory();
        });
        document.getElementById('sita-wall-btn-filter-history').addEventListener('click', function () {
          state.historyPage = 1;
          loadAssessmentHistory();
        });
        document.getElementById('sita-wall-btn-print-classroom').addEventListener('click', openClassroomPdfReport);
        document.getElementById('sita-wall-btn-prev-history').addEventListener('click', function () {
          if (state.historyPage > 1) {
            state.historyPage--;
            loadAssessmentHistory();
          }
        });
        document.getElementById('sita-wall-btn-next-history').addEventListener('click', function () {
          if (state.historyPage < state.historyTotalPages) {
            state.historyPage++;
            loadAssessmentHistory();
          }
        });

        // PDF modal buttons
        document.getElementById('sita-wall-btn-close-pdf').addEventListener('click', closePdfReport);
        document.getElementById('sita-wall-btn-print-pdf').addEventListener('click', printPdfReport);
        document.getElementById('sita-wall-btn-mode-booklet').addEventListener('click', function () { switchReportMode('booklet'); });
        document.getElementById('sita-wall-btn-mode-summary').addEventListener('click', function () { switchReportMode('summary'); });
      }

      // Initialization on Load
      window.addEventListener('DOMContentLoaded', function () {
        initTermAndYearOptions();
        initFormDate();
        switchLevel('k1');
        restoreDraftFromStorage();
        setupEventListeners();
        loadStudents();
        showToast('ยินดีต้อนรับ', 'เข้าสู่ระบบสมุดบันทึกพัฒนาการนักเรียนปฐมวัย โรงเรียนสีตบุตรบำรุง', 'info', 4000);
      });

    })();
