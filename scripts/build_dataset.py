#!/usr/bin/env python3
"""Enrich raw_official.json with Thai summaries, statuses, factions, relationships, and story arc guides."""

import json
import os
import re

DEVIL_FRUIT_TH = {
    "ゴムゴムの実 ヒトヒトの実 幻獣種 モデル 〝ニカ〟": "ผลโกมุ โกมุ (ยาง) / ผลฮิโตะ ฮิโตะ สัตว์มายา โมเดล \"นิกะ\"",
    "ヒトヒトの実": "ผลฮิโตะ ฮิโตะ (มนุษย์)",
    "ハナハナの実": "ผลฮานะ ฮานะ (งอกอวัยวะ)",
    "ヨミヨミの実": "ผลโยมิ โยมิ (คืนชีพ)",
    "人造悪魔の実(失敗作)": "ผลปีศาจเทียม (แบบล้มเหลวของเวก้าพังค์)",
    "バラバラの実": "ผลบาระ บาระ (แยกส่วน)",
    "グラグラの実 ヤミヤミの実": "ผลกุระ กุระ (สั่นสะเทือน) & ผลยามิ ยามิ (ความมืด)",
    "ウオウオの実 幻獣種 モデル 〝青龍〟": "ผลอุโอะ อุโอะ สัตว์มายา โมเดล \"มังกรฟ้า\"",
    "ソルソルの実": "ผลโซรุ โซรุ (วิญญาณ)",
    "グラグラの実": "ผลกุระ กุระ (สั่นสะเทือน)",
    "ウタウタの実": "ผลอุตะ อุตะ (เสียงเพลง)",
    "スケスケの実": "ผลสุเกะ สุเกะ (ล่องหน)",
    "トリトリの実 幻獣種 モデル 〝不死鳥(フェニックス)〟": "ผลโทริ โทริ สัตว์มายา โมเดล \"นกฟีนิกซ์\"",
    "メラメラの実": "ผลเมระ เมระ (ไฟ)",
    "モチモチの実": "ผลโมจิ โมจิ (โมจิ)",
    "ホルホルの実": "ผลโฮรุ โฮรุ (ฮอร์โมน)",
    "ニキュニキュの実": "ผลนิคิว นิคิว (อุ้งเท้าผลัก)",
    "マグマグの実": "ผลมากุ มากุ (แม็กมา)",
    "ピカピカの実": "ผลปิกะ ปิกะ (แสง)",
    "ヒエヒエの実": "ผลฮิเอะ ฮิเอะ (น้ำแข็ง)",
    "ズシズシの実": "ผลซุชิ ซุชิ (แรงโน้มถ่วง)",
    "モリモリの実": "ผลโมริ โมริ (ป่าไม้)",
    "モクモクの実": "ผลโมคุ โมคุ (ควัน)",
    "ネコネコの実 モデル 〝豹（レオパルド）〟": "ผลเนโกะ เนโกะ โมเดล \"เสือดาว\"",
    "ノミノミの実": "ผลโนมิ โนมิ (สมองขยายความจำไม่จำกัด)",
    "オペオペの実": "ผลโอเปะ โอเปะ (ผ่าตัด)",
    "ジキジキの実": "ผลจิกิ จิกิ (แม่เหล็ก)",
    "トシトシの実": "ผลโทชิ โทชิ (ควบคุมอายุ)",
    "メロメロの実": "ผลเมโร เมโร (หลงใหลกลายเป็นหิน)",
    "スナスナの実": "ผลสุนะ สุนะ (ทราย)",
    "イトイトの実": "ผลอิโตะ อิโตะ (ด้าย)",
    "カゲカゲの実": "ผลคาเงะ คาเงะ (เงา)",
    "ゴロゴロの実": "ผลโกโร โกโร (สายฟ้า)",
    "イヌイヌの実 幻獣種 モデル 〝大口真神(オオクチノマカミ)〟": "ผลอินุ อินุ สัตว์มายา โมเดล \"โอคุจิ โนะ มาคามิ\"",
    "ヒトヒトの実 幻獣種 モデル 〝大仏〟": "ผลฮิโตะ ฮิโตะ สัตว์มายา โมเดล \"พระพุทธรูปทองคำ\"",
}

THAI_MONTHS = [
    "", "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
]

ORIGIN_TH = {
    "東の海 フーシャ村": "อีสต์บลู • หมู่บ้านฟูชา",
    "東の海 シモツキ村": "อีสต์บลู • หมู่บ้านชิโมสึกิ",
    "東の海 ココヤシ村": "อีสต์บลู • หมู่บ้านโคโคยาชิ",
    "東の海 シロップ村": "อีสต์บลู • หมู่บ้านไซรัป",
    "北の海": "นอร์ทบลู",
    "北の海(ノースブルー) フレバンス": "นอร์ทบลู • เมืองเฟลแวนซ์",
    "南の海": "เซาท์บลู",
    "南の海(サウスブルー)": "เซาท์บลู",
    "南の海(サウスブルー) バテリラ": "เซาท์บลู • เกาะบาเทริลลา",
    "西の海": "เวสต์บลู",
    "西の海 オハラ": "เวสต์บลู • โอฮารา",
    "偉大なる航路 サクラ王国(旧ドラム王国)": "แกรนด์ไลน์ • อาณาจักรซากุระ (อาณาจักรดรัม)",
    "リュウグウ王国": "อาณาจักรริวกิว (เกาะเงือก)",
    "ワノ国": "อาณาจักรวาโนะคุนิ",
}


def to_age_th(s: str) -> str:
    if not s:
        return "-"
    return re.sub(r"(\d+)\s*歳", r"\1 ปี", s).replace("享年", "เสียชีวิตอายุ ")


def to_birthday_th(s: str) -> str:
    if not s:
        return "-"
    m = re.match(r"(\d+)月(\d+)日", s)
    if m:
        mon, day = int(m.group(1)), int(m.group(2))
        if 1 <= mon <= 12:
            return f"{day} {THAI_MONTHS[mon]}"
    return s


def to_height_th(s: str) -> str:
    if not s:
        return "-"
    return s.replace("cm", " ซม.")


FACTIONS = {
    "straw_hat": {
        "id": "straw_hat",
        "name_th": "กลุ่มหมวกฟาง",
        "name_en": "Straw Hat Pirates",
        "color": "#ef4444",
        "desc_th": "กลุ่มตัวเอกของเรื่อง นำโดยลูฟี่ ออกเดินทางเพื่อตามหาวันพีซและเป็นราชาโจรสลัด",
    },
    "yonko": {
        "id": "yonko",
        "name_th": "สี่จักรพรรดิ & ตำนาน",
        "name_en": "Four Emperors & Legends",
        "color": "#f59e0b",
        "desc_th": "ขั้วอำนาจโจรสลัดที่แข็งแกร่งที่สุดในโลกใหม่ รวมถึงตำนานยุคโกลด์ ดี โรเจอร์",
    },
    "marine": {
        "id": "marine",
        "name_th": "กองทัพเรือ",
        "name_en": "Marines",
        "color": "#3b82f6",
        "desc_th": "กำลังหลักทางทหารของรัฐบาลโลก มีหน้าที่ปราบปรามโจรสลัดและรักษาความสงบในท้องทะเล",
    },
    "world_gov": {
        "id": "world_gov",
        "name_th": "รัฐบาลโลก & ภาคีอัศวิน",
        "name_en": "World Government",
        "color": "#a855f7",
        "desc_th": "ผู้กุมอำนาจสูงสุดของโลกเบื้องหลัง ตั้งแต่ท่านอิม ห้าผู้เฒ่า ภาคีอัศวินเทพ จนถึง CP0",
    },
    "revolutionary": {
        "id": "revolutionary",
        "name_th": "คณะปฏิวัติ",
        "name_en": "Revolutionary Army",
        "color": "#10b981",
        "desc_th": "กองกำลังลับที่ต้องการโค่นล้มเผ่ามังกรฟ้าและรัฐบาลโลก นำโดยดราก้อน (พ่อของลูฟี่)",
    },
    "warlords_supernova": {
        "id": "warlords_supernova",
        "name_th": "เจ็ดเทพฯ & ยุคเลวร้ายที่สุด",
        "name_en": "Warlords & Worst Gen",
        "color": "#ec4899",
        "desc_th": "โจรสลัดชื่อดังยุคใหม่ (Supernovas) และอดีตเจ็ดเทพโจรสลัดที่มีบทบาทพลิกเกมโลก",
    },
    "allies_kingdoms": {
        "id": "allies_kingdoms",
        "name_th": "อาณาจักร & พันธมิตร",
        "name_en": "Allies & Kingdoms",
        "color": "#06b6d4",
        "desc_th": "ราชวงศ์ นักรบ และพันธมิตรสำคัญจากเกาะต่างๆ เช่น อลาบาสตา วาโนะคุนิ และเอลบัฟ",
    },
}

# Status codes: alive, deceased, missing, unknown
CHAR_META = {
    "luffy": ("มังกี้ ดี ลูฟี่", "Monkey D. Luffy", "straw_hat", "alive", "กัปตัน / 4 จักรพรรดิ", "พระเอกของเรื่อง ผู้มีพลังผลนิกะ (ยาง/เทพพระอาทิตย์) เป้าหมายคือเป็นราชาโจรสลัด"),
    "zoro": ("โรโรโนอา โซโล", "Roronoa Zoro", "straw_hat", "alive", "นักดาบ / มือขวา", "นักดาบ 3 ดาบ ผู้ฝันจะเป็นนักดาบอันดับหนึ่งของโลก เป็นลูกเรือคนแรกของลูฟี่"),
    "nami": ("นามิ", "Nami", "straw_hat", "alive", "ต้นหนเรือ", "ต้นหนเรืออัจฉริยะที่อ่านสภาพอากาศได้แม่นยำ ฝันจะเขียนแผนที่โลกให้สมบูรณ์"),
    "usopp": ("อุซป", "Usopp", "straw_hat", "alive", "พลซุ่มยิง", "นักแม่นปืนและนักประดิษฐ์ประจำเรือ ผู้ฝันจะเป็นนักรบผู้กล้าหาญแห่งท้องทะเล"),
    "sanji": ("ซันจิ", "Sanji", "straw_hat", "alive", "กุ๊กประจำเรือ", "สุดยอดเชฟที่ใช้เพลงเตะต่อสู้ไม่ใช้มือ ฝันจะค้นพบทะเลออลบลู"),
    "chopper": ("โทนี่ โทนี่ ช็อปเปอร์", "Tony Tony Chopper", "straw_hat", "alive", "หมอประจำเรือ", "กวางเรนเดียร์ที่กินผลมนุษย์ ฝันจะเป็นหมอที่รักษาได้ทุกโรคในโลก"),
    "robin": ("นิโค โรบิน", "Nico Robin", "straw_hat", "alive", "นักโบราณคดี", "ผู้รอดชีวิตจากโอฮารา และเป็นคนเดียวในกลุ่มที่อ่านอักษรโบราณโพเนกลีฟได้"),
    "franky": ("แฟรงกี้", "Franky", "straw_hat", "alive", "ช่างต่อเรือ", "ไซบอร์กผู้สร้างเรือเทาซันด์ซันนี่ ฝันจะสร้างเรือที่แล่นไปจนสุดขอบโลก"),
    "brook": ("บรู๊ค", "Brook", "straw_hat", "alive", "นักดนตรี", "โครงกระดูกมีชีวิตจากผลคืนชีพ มีสัญญาที่ต้องกลับไปหาปลาวาฬลาบูน"),
    "Jinbe": ("จินเบ", "Jinbe", "straw_hat", "alive", "นายท้ายเรือ / อดีตเจ็ดเทพฯ", "มนุษย์เงือกอดีตเจ็ดเทพโจรสลัด ผู้เชี่ยวชาญคาราเต้มนุษย์เงือกและเป็นเสาหลักของกลุ่ม"),

    "Nefeltari_Vivi": ("เนเฟลตารี วีวี่", "Nefeltari Vivi", "allies_kingdoms", "missing", "เจ้าหญิงแห่งอลาบาสตา", "เพื่อนร่วมเดินทางคนสำคัญที่กลุ่มหมวกฟางนับเป็นพวกพ้อง ปัจจุบันกำลังหลบซ่อนตัวหลังเหตุการณ์ที่แมรีจัวส์"),
    "Kouduki_momonosuke": ("โคสึกิ โมโมโนะสุเกะ", "Kozuki Momonosuke", "allies_kingdoms", "alive", "โชกุนแห่งวาโนะคุนิ", "ลูกชายของโอเด้ง เติบโตขึ้นเป็นโชกุนผู้ปกครองวาโนะคุนิและเป็นพันธมิตรของลูฟี่"),
    "YAMATO": ("ยามาโตะ", "Yamato", "allies_kingdoms", "alive", "ผู้พิทักษ์วาโนะคุนิ", "ลูกของไคโดที่เทิดทูนโอเด้ง และเลือกอยู่ปกป้องอาณาจักรวาโนะคุนิ"),
    "carrot": ("แครอท", "Carrot", "allies_kingdoms", "alive", "ผู้นำเผ่ามิงค์", "นักรบเผ่ามิงค์จากเกาะโซที่ร่วมผจญภัยกับกลุ่มหมวกฟางในภาคโฮลเค้กและวาโนะ"),
    "Laboon": ("ลาบูน", "Laboon", "allies_kingdoms", "alive", "ปลาวาฬยักษ์", "ปลาวาฬที่รอคอยกลุ่มโจรสลัดรัมบาร์ (กลุ่มเก่าของบรู๊ค) อยู่ที่แหลมแฝดมานานกว่า 50 ปี"),

    "Shanks": ("แชงค์ส (ผมแดง)", "Shanks", "yonko", "alive", "4 จักรพรรดิ", "ผู้มอบหมวกฟางให้ลูฟี่ และเป็นแรงบันดาลใจให้ลูฟี่ออกทะเล ปัจจุบันเริ่มเคลื่อนไหวชิงวันพีซ"),
    "Buggy": ("บากี้ (ตัวตลก)", "Buggy", "yonko", "alive", "4 จักรพรรดิ / ผู้นำครอสกิลด์", "อดีตเด็กฝึกหัดเรือโรเจอร์ที่ดวงดีจนได้เป็น 4 จักรพรรดิ ร่วมก่อตั้ง Cross Guild กับมิฮอว์คและคร็อกโคไดล์"),
    "Marshall_D_Teech": ("มาร์แชล ดี ทีช (หนวดดำ)", "Marshall D. Teach", "yonko", "alive", "4 จักรพรรดิ", "โจรสลัดผู้ใช้พลังผลปีศาจได้ถึง 2 ชนิด (ความมืด + สั่นสะเทือน) ศัตรูตัวฉกาจของลูฟี่"),
    "Kaido": ("ไคโด", "Kaido", "yonko", "unknown", "อดีต 4 จักรพรรดิ", "สิ่งมีชีวิตที่แข็งแกร่งที่สุดในโลก ผู้ครองวาโนะคุนีก่อนพ่ายแพ้ให้ลูฟี่ (Gear 5)"),
    "CharlotteLinlin": ("ชาร์ล็อตต์ ลินลิน (บิ๊กมัม)", "Charlotte Linlin", "yonko", "unknown", "อดีต 4 จักรพรรดิ", "ราชินีแห่งท็อตโตะแลนด์ แม่ของลูกๆ นับสิบคน พ่ายแพ้ให้ลอว์และคิดที่วาโนะคุนิ"),
    "edward_newgate": ("เอ็ดเวิร์ด นิวเกต (หนวดขาว)", "Edward Newgate", "yonko", "deceased", "อดีต 4 จักรพรรดิ (เสียชีวิต)", "ชายที่แข็งแกร่งที่สุดในโลกยุคก่อน เสียชีวิตในสงครามมารีนฟอร์ดเพื่อช่วยเอส"),
    "Gold_Roger": ("โกล ดี โรเจอร์", "Gol D. Roger", "yonko", "deceased", "ราชาโจรสลัด (เสียชีวิต)", "ผู้พิชิตแกรนด์ไลน์และจุดชนวนยุคสมัยแห่งโจรสลัดก่อนถูกประหาร"),
    "Silvers_Rayleigh": ("ซิลเวอร์ส เรย์ลี่", "Silvers Rayleigh", "yonko", "alive", "อดีตรองกัปตันกลุ่มโรเจอร์", "ราชานรก ผู้ฝึกสอนการใช้ฮาคิทั้ง 3 รูปแบบให้ลูฟี่ในช่วง 2 ปี"),
    "Kozuki_Oden": ("โคสึกิ โอเด้ง", "Kozuki Oden", "yonko", "deceased", "ไดเมียวแห่งวาโนะ (เสียชีวิต)", "ซามูไรระดับตำนานที่เคยขึ้นเรือทั้งหนวดขาวและโรเจอร์เพื่อไปยังเกาะสุดท้าย"),

    "Ben_Beckman": ("เบ็น เบ็คแมน", "Ben Beckman", "yonko", "alive", "รองกัปตันกลุ่มผมแดง", "มือขวาของแชงค์ส ผู้มีสติปัญญาและฝีมือทัดเทียมจักรพรรดิ"),
    "UTA": ("อูตะ", "Uta", "yonko", "unknown", "นักร้องระดับโลก / ลูกสาวแชงค์ส", "นักร้องสาวเสียงสวรรค์จากภาค Film Red และเพื่อนสมัยเด็กของลูฟี่"),
    "Shiryu": ("ชิริว แห่งสายฝน", "Shiryu", "yonko", "alive", "กัปตันเรือที่ 2 กลุ่มหนวดดำ", "อดีตหัวหน้าผู้คุมอิมเพลล์ดาวน์ ผู้ครอบครองผลล่องหน"),
    "marco": ("มัลโก้", "Marco", "yonko", "alive", "อดีตหัวหน้าหน่วยที่ 1 หนวดขาว", "ผู้ครอบครองผลนกฟีนิกซ์ พันธมิตรคนสำคัญที่ช่วยลูฟี่ทั้งในมารีนฟอร์ดและวาโนะ"),
    "ace": ("โปโตกัส ดี เอส", "Portgas D. Ace", "yonko", "deceased", "พี่ชายร่วมสาบานของลูฟี่ (เสียชีวิต)", "ลูกชายแท้ๆ ของโรเจอร์และหัวหน้าหน่วยที่ 2 หนวดขาว เสียชีวิตขณะปกป้องลูฟี่"),
    "Charlotte_Katakuri": ("ชาร์ล็อตต์ คาตาคุริ", "Charlotte Katakuri", "yonko", "alive", "แม่ทัพขนมหวานกลุ่มบิ๊กมัม", "ลูกชายคนเก่งของบิ๊กมัม ผู้มองเห็นอนาคตได้และต่อสู้กับลูฟี่อย่างสมศักดิ์ศรี"),

    "Monkey_D_Dragon": ("มังกี้ ดี ดราก้อน", "Monkey D. Dragon", "revolutionary", "alive", "ผู้บัญชาการคณะปฏิวัติ", "พ่อแท้ๆ ของลูฟี่ และลูกชายของการ์ป อาชญากรที่รัฐบาลโลกต้องการตัวมากที่สุด"),
    "sabo": ("ซาโบ้", "Sabo", "revolutionary", "alive", "เสนาธิการคณะปฏิวัติ (อันดับ 2)", "พี่ชายร่วมสาบานอีกคนของลูฟี่และเอส ผู้สืบทอดพลังผลไฟต่อจากเอส"),
    "Emporio_Ivankov": ("เอ็มโพริโอ อิวานคอฟ", "Emporio Ivankov", "revolutionary", "alive", "ผู้บัญชาการกองทัพ G", "ราชินีกระเทยและแกนนำคณะปฏิวัติ ผู้ช่วยชีวิตลูฟี่ในอิมเพลล์ดาวน์"),
    "Koala": ("โคอาล่า", "Koala", "revolutionary", "alive", "ครูฝึกคาราเต้มนุษย์เงือก", "เจ้าหน้าที่คณะปฏิวัติที่ทำงานคู่กับซาโบ้และอดีตทาสที่ได้รับการปลดปล่อย"),
    "Bartholomew_Kuma": ("บาโซโลมิว คุมะ", "Bartholomew Kuma", "revolutionary", "unknown", "ผู้ก่อตั้งคณะปฏิวัติ / อดีตเจ็ดเทพฯ", "ผู้เสียสละตัวเองเป็นไซบอร์กและปกป้องกลุ่มหมวกฟางที่ชาบอนดี้ พ่อบุญธรรมของบอนนี่"),

    "Monkey_D_Garp": ("มังกี้ ดี การ์ป", "Monkey D. Garp", "marine", "missing", "วีรบุรุษกองทัพเรือ", "ปู่ของลูฟี่และพ่อของดราก้อน ล่าสุดหายสาบสูญที่เกาะฮาจิโนะสึหลังช่วยโคบี้"),
    "Sengoku": ("เซ็นโงคุ", "Sengoku", "marine", "alive", "อดีตจอมพลเรือ", "อดีตผู้นำสูงสุดของกองทัพเรือ ปัจจุบันทำหน้าที่ผู้ตรวจการ"),
    "Sakazuki": ("ซาคาสุกิ (อาคาอินุ)", "Sakazuki", "marine", "alive", "จอมพลกองทัพเรือคนปัจจุบัน", "ผู้ยึดมั่นในความยุติธรรมแบบเด็ดขาด และเป็นผู้สังหารเอสในสงครามมารีนฟอร์ด"),
    "Borsalino": ("โบลซาลิโน่ (คิซารุ)", "Borsalino", "marine", "alive", "พลเรือเอก", "ผู้ใช้พลังผลแสง ผู้ปฏิบัติหน้าที่ในเหตุการณ์เอ็กเฮดด้วยความขัดแย้งในใจ"),
    "kuzan": ("คุซัน (อาโอคิยิ)", "Kuzan", "marine", "alive", "อดีตพลเรือเอก (เข้ากลุ่มหนวดดำ)", "อดีตพลเรือเอกผู้ใช้พลังน้ำแข็ง แยกทางกับกองทัพเรือหลังแพ้ซาคาสุกิและไปอยู่กับหนวดดำ"),
    "fujitora": ("อิชโช (ฟูจิโทระ)", "Issho", "marine", "alive", "พลเรือเอก", "พลเอกตาบอดผู้ใช้พลังแรงโน้มถ่วง ผู้ผลักดันให้ยกเลิกระบบเจ็ดเทพโจรสลัด"),
    "Aramaki": ("อารามากิ (เรียวคุกิว)", "Aramaki", "marine", "alive", "พลเรือเอก", "พลเอกผู้ใช้พลังป่าไม้ ผู้ภักดีต่อระบบชนชั้นของรัฐบาลโลก"),
    "Coby": ("โคบี้", "Coby", "marine", "alive", "นาวาเอก / หน่วย SWORD", "เด็กหนุ่มที่ลูฟี่ช่วยไว้ในตอนแรกของเรื่อง เติบโตเป็นดาวรุ่งแห่งกองทัพเรือ"),
    "smoker": ("สโมคเกอร์", "Smoker", "marine", "alive", "พลเรือโท", "นายทหารเรือที่ไล่ล่าลูฟี่มาตั้งแต่โล้กทาวน์"),
    "tashigi": ("ทาชิงิ", "Tashigi", "marine", "alive", "นาวาเอก", "นักดาบหญิงแห่งกองทัพเรือ ผู้ช่วยคนสนิทของสโมคเกอร์"),

    "Imu": ("ท่านอิม", "Imu", "world_gov", "alive", "ราชาลึกลับผู้ปกครองโลก", "ตัวตนลึกลับที่นั่งบนบัลลังก์ว่างเปล่าเหนือห้าผู้เฒ่า เป็นบอสใหญ่ตัวจริงของรัฐบาลโลก"),
    "St_Jaygarcia_Saturn": ("เซนต์ เจย์การ์เซีย แซทเทิร์น", "St. Jaygarcia Saturn", "world_gov", "deceased", "อดีต 1 ใน 5 ผู้เฒ่า (เสียชีวิต)", "ผู้ดูแลด้านวิทยาศาสตร์และการป้องกันประเทศ ผู้มีบทบาทหลักในภาคเอ็กเฮด"),
    "St_Figarland_Garling": ("เซนต์ ฟิการ์แลนด์ การ์ลิง", "St. Figarland Garling", "world_gov", "alive", "1 ใน 5 ผู้เฒ่าคนใหม่", "อดีตผู้บัญชาการสูงสุดของภาคีอัศวินเทพ เลื่อนขั้นขึ้นมาแทนแซทเทิร์น"),
    "Saint_Figarland_Shamrock": ("เซนต์ ฟิการ์แลนด์ แชมร็อก", "St. Figarland Shamrock", "world_gov", "alive", "ผู้บัญชาการภาคีอัศวินเทพ", "ผู้บัญชาการภาคีอัศวินเทพที่มีใบหน้าคล้ายแชงค์ส ปรากฏตัวในภาคเอลบัฟ"),
    "Rob_Lucci": ("ร็อบ ลุจจิ", "Rob Lucci", "world_gov", "alive", "สายลับ CP0", "สุดยอดสายลับแห่งรัฐบาลโลก ศัตรูเก่าจากเอนิเอสล็อบบี้ที่กลับมาปะทะลูฟี่อีกครั้ง"),
    "Vegapunk": ("ดร. เวก้าพังค์", "Dr. Vegapunk", "world_gov", "unknown", "นักวิทยาศาสตร์อัจฉริยะ", "ผู้ล่วงรู้ความลับของร้อยปีที่ว่างเปล่าและสร้างเทคโนโลยีล้ำหน้าให้รัฐบาลโลก"),

    "law": ("ทราฟัลการ์ ดี วอเตอร์ ลอว์", "Trafalgar D. Water Law", "warlords_supernova", "alive", "กัปตันกลุ่มฮาร์ท / ยุคเลวร้ายที่สุด", "พันธมิตรสำคัญของลูฟี่ตั้งแต่พังค์ฮาซาร์ดจนถึงวาโนะคุนิ ผู้ใช้พลังผลผ่าตัด"),
    "kid": ("ยูสทัส คิด", "Eustass Kid", "warlords_supernova", "unknown", "กัปตันกลุ่มคิด / ยุคเลวร้ายที่สุด", "คู่แข่งของลูฟี่และลอว์ที่ร่วมโค่นบิ๊กมัม แต่พ่ายแพ้ให้กลุ่มผมแดงที่เอลบัฟ"),
    "Jewelry_Bonney": ("จิวเวลรี่ บอนนี่", "Jewelry Bonney", "warlords_supernova", "alive", "กัปตันกลุ่มบอนนี่ / ลูกสาวคุมะ", "หญิงสาวผู้ใช้พลังปรับเปลี่ยนอายุ เดินทางเพื่อตามหาความจริงของพ่อ (คุมะ)"),
    "Dracule_Mihawk": ("จูราคิล มิฮอว์ค (ตาเหยี่ยว)", "Dracule Mihawk", "warlords_supernova", "alive", "นักดาบอันดับ 1 ของโลก / ครอสกิลด์", "เป้าหมายสูงสุดของโซโล และเป็นแกนนำตัวจริงด้านกำลังรบของกลุ่ม Cross Guild"),
    "Boa_Hancock": ("โบอา แฮนค็อก", "Boa Hancock", "warlords_supernova", "alive", "จักรพรรดินีโจรสลัด", "ผู้นำเผ่าคุจาแห่งอเมซอนลิลลี่ ผู้หลงรักและคอยช่วยเหลือลูฟี่"),
    "Crocodile": ("เซอร์ คร็อกโคไดล์", "Crocodile", "warlords_supernova", "alive", "อดีตเจ็ดเทพฯ / ครอสกิลด์", "บอสใหญ่ภาคอลาบาสตา ปัจจุบันร่วมก่อตั้ง Cross Guild เพื่อล่าค่าหัวทหารเรือ"),
    "doflamingo": ("ดองกี้โฮเต้ โดฟลามิงโก้", "Donquixote Doflamingo", "warlords_supernova", "alive", "อดีตเจ็ดเทพฯ (ถูกขังอิมเพลล์ดาวน์)", "อดีตเผ่ามังกรฟ้าและผู้ปกครองเดรสโรซ่า ปัจจุบันถูกจองจำอยู่ในคุกนรก"),
    "Gecko_Moria": ("เก็กโค โมเรีย", "Gecko Moria", "warlords_supernova", "unknown", "อดีตเจ็ดเทพฯ", "บอสภาคทริลเลอร์บาร์ค ผู้ใช้พลังควบคุมเงา"),
    "Eneru": ("เอเนลู", "Eneru", "warlords_supernova", "alive", "อดีตเทพแห่งสกายเปีย", "ผู้ใช้พลังสายฟ้าที่พ่ายแพ้ให้ลูฟี่ (ยาง) และเดินทางไปยังดวงจันทร์"),

    "loki": ("เจ้าชายโลกิ", "Loki", "allies_kingdoms", "alive", "เจ้าชายต้องคำสาปแห่งเอลบัฟ", "เจ้าชายยักษ์แห่งเอลบัฟที่ถูกผนึกไว้ และเป็นกุญแจสำคัญในภาคเอลบัฟ"),
    "Harald": ("กษัตริย์ฮาราลด์", "Harald", "allies_kingdoms", "deceased", "อดีตกษัตริย์แห่งเอลบัฟ (เสียชีวิต)", "กษัตริย์ผู้ยิ่งใหญ่ในอดีตของเอลบัฟ พ่อของโลกิที่มีบทบาทในปริศนาประวัติศาสตร์เอลบัฟ"),
}

# Relationships: (source, target, type, label_th)
# types: crew, family, ally, rival, gov
RELATIONSHIPS = [
    # Straw Hats
    ("luffy", "zoro", "crew", "กัปตัน - มือขวา"),
    ("luffy", "nami", "crew", "กัปตัน - ต้นหนเรือ"),
    ("luffy", "usopp", "crew", "กัปตัน - พลซุ่มยิง"),
    ("luffy", "sanji", "crew", "กัปตัน - กุ๊ก"),
    ("luffy", "chopper", "crew", "กัปตัน - หมอ"),
    ("luffy", "robin", "crew", "กัปตัน - นักโบราณคดี"),
    ("luffy", "franky", "crew", "กัปตัน - ช่างต่อเรือ"),
    ("luffy", "brook", "crew", "กัปตัน - นักดนตรี"),
    ("luffy", "Jinbe", "crew", "กัปตัน - นายท้ายเรือ"),
    ("brook", "Laboon", "ally", "สัญญารอคอย 50 ปี"),

    # Family & Sworn Brothers
    ("luffy", "ace", "family", "พี่น้องร่วมสาบาน"),
    ("luffy", "sabo", "family", "พี่น้องร่วมสาบาน"),
    ("ace", "sabo", "family", "พี่น้องร่วมสาบาน"),
    ("Monkey_D_Garp", "Monkey_D_Dragon", "family", "พ่อ - ลูก"),
    ("Monkey_D_Dragon", "luffy", "family", "พ่อ - ลูก"),
    ("Monkey_D_Garp", "luffy", "family", "ปู่ - หลาน"),
    ("Gold_Roger", "ace", "family", "พ่อ - ลูก"),
    ("Bartholomew_Kuma", "Jewelry_Bonney", "family", "พ่อบุญธรรม - ลูกสาว"),
    ("Kaido", "YAMATO", "family", "พ่อ - ลูก (ขัดแย้ง)"),
    ("CharlotteLinlin", "Charlotte_Katakuri", "family", "แม่ - ลูก"),
    ("Kozuki_Oden", "Kouduki_momonosuke", "family", "พ่อ - ลูก"),
    ("Harald", "loki", "family", "พ่อ - ลูก"),
    ("Shanks", "UTA", "family", "พ่อบุญธรรม - ลูกสาว"),
    ("St_Figarland_Garling", "Saint_Figarland_Shamrock", "family", "สายเลือดฟิการ์แลนด์"),

    # Mentors, Allies, Former Crews
    ("Shanks", "luffy", "ally", "ผู้มอบหมวกฟาง / แรงบันดาลใจ"),
    ("Shanks", "Ben_Beckman", "crew", "กัปตัน - รองกัปตัน"),
    ("Shanks", "Buggy", "ally", "เพื่อนเก่าเรือโรเจอร์"),
    ("Gold_Roger", "Silvers_Rayleigh", "crew", "กัปตัน - รองกัปตัน"),
    ("Gold_Roger", "Kozuki_Oden", "crew", "ร่วมเดินทางสู่ราฟเทล"),
    ("Silvers_Rayleigh", "luffy", "ally", "อาจารย์สอนฮาคิ"),
    ("edward_newgate", "ace", "crew", "พ่อบุญธรรม - หัวหน้าหน่วย"),
    ("edward_newgate", "marco", "crew", "กัปตัน - มือขวา"),
    ("luffy", "Nefeltari_Vivi", "ally", "พวกพ้องคนสำคัญ"),
    ("luffy", "law", "ally", "พันธมิตรโค่นจักรพรรดิ"),
    ("luffy", "Kouduki_momonosuke", "ally", "พันธมิตรวาโนะคุนิ"),
    ("luffy", "Boa_Hancock", "ally", "หลงรักและช่วยเหลือ"),
    ("luffy", "Coby", "ally", "เพื่อนต่างขั้ว"),
    ("luffy", "carrot", "ally", "ร่วมผจญภัย"),
    ("Monkey_D_Dragon", "sabo", "crew", "ผู้บัญชาการ - เสนาธิการ"),
    ("Monkey_D_Dragon", "Emporio_Ivankov", "crew", "ผู้ร่วมก่อตั้งคณะปฏิวัติ"),
    ("Monkey_D_Dragon", "Bartholomew_Kuma", "crew", "ผู้ร่วมก่อตั้งคณะปฏิวัติ"),
    ("sabo", "Koala", "crew", "คู่หูคณะปฏิวัติ"),
    ("Buggy", "Dracule_Mihawk", "ally", "พันธมิตร Cross Guild"),
    ("Buggy", "Crocodile", "ally", "พันธมิตร Cross Guild"),

    # Marines & World Gov Hierarchy
    ("Imu", "St_Jaygarcia_Saturn", "gov", "ผู้ปกครองสูงสุด - ห้าผู้เฒ่า"),
    ("Imu", "St_Figarland_Garling", "gov", "ผู้ปกครองสูงสุด - ห้าผู้เฒ่า"),
    ("St_Figarland_Garling", "Saint_Figarland_Shamrock", "gov", "ภาคีอัศวินเทพ"),
    ("Sakazuki", "Borsalino", "gov", "จอมพล - พลเรือเอก"),
    ("Sakazuki", "fujitora", "gov", "จอมพล - พลเรือเอก"),
    ("Sakazuki", "Aramaki", "gov", "จอมพล - พลเรือเอก"),
    ("Monkey_D_Garp", "Coby", "ally", "อาจารย์ - ศิษย์"),
    ("smoker", "tashigi", "gov", "ผู้บังคับบัญชา - ผู้ช่วย"),
    ("Marshall_D_Teech", "kuzan", "crew", "กัปตัน - พันธมิตรกลุ่มหนวดดำ"),
    ("Marshall_D_Teech", "Shiryu", "crew", "กัปตัน - กัปตันเรือที่ 2"),

    # Major Rivalries & Conflicts
    ("luffy", "Marshall_D_Teech", "rival", "คู่ปรับชิงวันพีซ"),
    ("luffy", "Kaido", "rival", "ศึกตัดสินวาโนะคุนิ"),
    ("luffy", "Sakazuki", "rival", "ศัตรูที่สังหารเอส"),
    ("luffy", "Rob_Lucci", "rival", "คู่ปรับ CP0"),
    ("luffy", "doflamingo", "rival", "ศึกเดรสโรซ่า"),
    ("luffy", "Crocodile", "rival", "ศึกอลาบาสตา"),
    ("luffy", "Eneru", "rival", "ศึกเกาะแห่งท้องฟ้า"),
    ("luffy", "Charlotte_Katakuri", "rival", "ศึกตัดสินโลกกระจก"),
    ("zoro", "Dracule_Mihawk", "rival", "เป้าหมายอันดับ 1"),
    ("law", "doflamingo", "rival", "แค้นฝังใจ"),
    ("law", "CharlotteLinlin", "rival", "ร่วมโค่นบิ๊กมัม"),
    ("kid", "CharlotteLinlin", "rival", "ร่วมโค่นบิ๊กมัม"),
    ("kid", "Shanks", "rival", "พ่ายแพ้ที่เอลบัฟ"),
    ("Gold_Roger", "Monkey_D_Garp", "rival", "คู่ปรับแห่งยุค"),
    ("Gold_Roger", "edward_newgate", "rival", "คู่ปรับตลอดกาล"),
    ("Sakazuki", "kuzan", "rival", "ดวลชิงตำแหน่งจอมพล"),
    ("Vegapunk", "St_Jaygarcia_Saturn", "rival", "ความขัดแย้งที่เอ็กเฮด"),
]

STORY_META = {
    "east_blue": ("อีสต์บลู", "East Blue Saga", "จุดเริ่มต้นการผจญภัย ลูฟี่รวบรวมลูกเรือชุดแรก (โซโล นามิ อุซป ซันจิ) และได้ค่าหัวแรกก่อนเข้าแกรนด์ไลน์", ["luffy", "zoro", "nami", "usopp", "sanji", "Shanks", "Buggy", "Coby"]),
    "alabasta": ("อลาบาสตา", "Alabasta Saga", "ช่วยเหลือเจ้าหญิงวีวี่โค่นล้มคร็อกโคไดล์ (เจ็ดเทพโจรสลัดคนแรกที่ปราบ) และได้นิโค โรบิน ขึ้นเรือ", ["luffy", "Nefeltari_Vivi", "Crocodile", "chopper", "robin", "ace"]),
    "skypiea": ("เกาะแห่งท้องฟ้า สกายเปีย", "Sky Island Saga", "ผจญภัยเหนือเมฆ 10,000 เมตร ปะทะเทพเอเนลูผู้ใช้พลังสายฟ้า และค้นพบร่องรอยข้อความของโรเจอร์", ["luffy", "robin", "Eneru", "Marshall_D_Teech"]),
    "davy_back_fight": ("เดวี แบ็ค ไฟต์", "Water 7 Saga", "การแข่งขันชิงลูกเรือสุดป่วนกับกลุ่มฟ็อกซี่ ก่อนเผชิญหน้าพลเอกอาโอคิยิเป็นครั้งแรก", ["luffy", "kuzan"]),
    "water_seven": ("วอเตอร์เซเว่น", "Water 7 Saga", "เมืองแห่งช่างต่อเรือที่กลุ่มหมวกฟางต้องเผชิญวิกฤตเรือโกอิ้งแมรี่ และการหายตัวไปของโรบิน", ["luffy", "usopp", "franky", "robin", "Rob_Lucci"]),
    "enies_lobby": ("เอนิเอสล็อบบี้", "Water 7 Saga", "กลุ่มหมวกฟางประกาศสงครามกับรัฐบาลโลกเพื่อชิงตัวโรบินคืนจาก CP9 และได้เรือเทาซันด์ซันนี่", ["luffy", "robin", "Rob_Lucci", "franky", "Monkey_D_Garp"]),
    "thriller_bark": ("ทริลเลอร์บาร์ค", "Thriller Bark Saga", "ผจญภัยเกาะผีสิงของเก็กโค โมเรีย ได้บรู๊คขึ้นเรือ และเผชิญหน้ากับคุมะ", ["luffy", "brook", "Gecko_Moria", "Bartholomew_Kuma", "zoro"]),
    "sabaody": ("หมู่เกาะชาบอนดี้", "Summit War Saga", "เปิดตัวเหล่ายุคสมัยที่เลวร้ายที่สุด (ลอว์, คิด) ก่อนถูกพลเอกคิซารุและคุมะแยกย้ายกระจัดกระจาย", ["luffy", "law", "kid", "Silvers_Rayleigh", "Borsalino", "Bartholomew_Kuma"]),
    "amazon_lily": ("อเมซอนลิลลี่", "Summit War Saga", "ลูฟี่ตกลงบนเกาะสตรีและได้ใจจักรพรรดินีโบอา แฮนค็อก ก่อนรู้ข่าวการประหารเอส", ["luffy", "Boa_Hancock"]),
    "impel_down": ("คุกนรกอิมเพลล์ดาวน์", "Summit War Saga", "ลูฟี่บุกคุกใต้ทะเลที่แน่นหนาที่สุดเพื่อช่วยเอส ร่วมมือกับอิวานคอฟ จินเบ บากี้ และคร็อกโคไดล์", ["luffy", "ace", "Jinbe", "Emporio_Ivankov", "Buggy", "Crocodile"]),
    "marineford": ("สงครามมารีนฟอร์ด", "Summit War Saga", "มหาสงครามระหว่างกลุ่มหนวดขาวกับกองทัพเรือ เอสและหนวดขาวเสียชีวิต ปิดฉากยุคเก่าและเริ่มฝึก 2 ปี", ["luffy", "ace", "edward_newgate", "Sakazuki", "Shanks", "Marshall_D_Teech"]),
    "fishman_island": ("เกาะเงือก", "Fish-Man Island Saga", "การรวมตัวอีกครั้งหลังผ่านไป 2 ปี ดำดิ่งสู่โลกใต้ทะเลและปูทางสู่พันธมิตรกับจินเบ", ["luffy", "Jinbe", "sabo"]),
    "punk_hazard": ("พังค์ฮาซาร์ด", "Dressrosa Saga", "ก้าวเข้าสู่โลกใหม่ จับมือเป็นพันธมิตรกับทราฟัลการ์ ลอว์ เพื่อเป้าหมายโค่น 4 จักรพรรดิไคโด", ["luffy", "law", "smoker", "tashigi", "Kouduki_momonosuke"]),
    "dressrosa": ("เดรสโรซ่า", "Dressrosa Saga", "โค่นล้มโดฟลามิงโก้ ซาโบ้ปรากฏตัวอีกครั้งและรับสืบทอดผลไฟ พร้อมก่อตั้งกองเรือใหญ่หมวกฟาง", ["luffy", "law", "sabo", "doflamingo", "fujitora"]),
    "zou": ("เกาะโซ", "Whole Cake Island Saga", "พบเผ่ามิงค์และรู้ความลับของโรดโพเนกลีฟสีแดง 4 ก้อนที่ใช้เดินทางไปยังเกาะสุดท้ายราฟเทล", ["luffy", "carrot", "Kouduki_momonosuke", "law"]),
    "wholecakeisland": ("เกาะโฮลเค้ก", "Whole Cake Island Saga", "บุกอาณาเขตของ 4 จักรพรรดิบิ๊กมัมเพื่อชิงตัวซันจิคืน และศึกดวลเดือดกับคาตาคุริ", ["luffy", "sanji", "CharlotteLinlin", "Charlotte_Katakuri", "Jinbe"]),
    "levely": ("การประชุมโลก (เรเวอรี่)", "Wano Country Saga", "ผู้นำประเทศต่างๆ รวมตัวที่แมรีจัวส์ คณะปฏิวัติบุกช่วยคุมะ และเผยโฉม 'ท่านอิม'", ["Imu", "sabo", "Nefeltari_Vivi", "Bartholomew_Kuma"]),
    "land_of_wano": ("อาณาจักรวาโนะคุนิ", "Wano Country Saga", "มหาศึกโค่น 2 จักรพรรดิ (ไคโด & บิ๊กมัม) ลูฟี่ปลุกพลังผลนิกะ (Gear 5) และขึ้นเป็น 4 จักรพรรดิ", ["luffy", "Kaido", "CharlotteLinlin", "YAMATO", "Kouduki_momonosuke", "law", "kid"]),
    "egghead": ("เกาะแห่งอนาคต เอ็กเฮด", "Final Saga", "พบ ดร. เวก้าพังค์ เผชิญหน้าห้าผู้เฒ่าและคิซารุ เปิดเผยความลับของโลกที่กำลังจมทะเล", ["luffy", "Vegapunk", "Jewelry_Bonney", "Borsalino", "St_Jaygarcia_Saturn", "Rob_Lucci"]),
    "elbaph": ("ดินแดนคนยักษ์ เอลบัฟ", "Final Saga", "มุ่งหน้าสู่เกาะคนยักษ์ที่ใฝ่ฝัน เผชิญปริศนาเจ้าชายโลกิ ตำนานฮาราลด์ และการรุกรานของภาคีอัศวินเทพ", ["luffy", "loki", "Harald", "Saint_Figarland_Shamrock", "St_Figarland_Garling"]),
}

# Per-arc interactive events: joined_crew, deaths, bounty_milestone, turning_points
ARC_EVENTS = {
    "east_blue": {
        "joined_crew": ["zoro", "nami", "usopp", "sanji"],
        "deaths": ["Gold_Roger"],
        "bounty_milestone": "ลูฟี่ได้ค่าหัวแรก ฿ 30 ล้าน เบรี",
        "turning_points": [
            "โกล ดี โรเจอร์ ถูกประหาร จุดชนวนยุคสมัยแห่งโจรสลัด",
            "แชงค์สมอบหมวกฟางให้ลูฟี่",
            "รวมพลกลุ่มหมวกฟาง 5 คนแรกก่อนเข้าสู่แกรนด์ไลน์",
        ],
    },
    "alabasta": {
        "joined_crew": ["chopper", "robin"],
        "deaths": [],
        "bounty_milestone": "ลูฟี่ค่าหัวพุ่งเป็น ฿ 100 ล้าน / โซโล ฿ 60 ล้าน",
        "turning_points": [
            "ช็อปเปอร์ (จากเกาะดรัม) และ นิโค โรบิน ขึ้นเรือเป็นลูกเรือ",
            "ลูฟี่โค่นเจ็ดเทพโจรสลัดคนแรก (คร็อกโคไดล์)",
            "เจ้าหญิงวีวี่กลายเป็นพวกพ้องตลอดกาลของกลุ่มหมวกฟาง",
        ],
    },
    "skypiea": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ยังไม่ปรับค่าหัว (เหตุการณ์เกิดเหนือเมฆ 10,000 เมตร)",
        "turning_points": [
            "พบข้อความของโรเจอร์สลักไว้ที่ระฆังทองคำ",
            "ลูฟี่ปราบเอเนลู (ผู้ใช้พลังสายฟ้า) ด้วยคุณสมบัติของยาง",
        ],
    },
    "davy_back_fight": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ไม่มีการปรับค่าหัว",
        "turning_points": [
            "เผชิญหน้าพลเรือเอกอาโอคิยิ (คุซัน) เป็นครั้งแรกและพ่ายแพ้อย่างหมดรูป",
            "ปูทางสู่วิกฤตของนิโค โรบินในวอเตอร์เซเว่น",
        ],
    },
    "water_seven": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ไม่มีการปรับค่าหัว (ช่วงวิกฤตภายในกลุ่ม)",
        "turning_points": [
            "เรือโกอิ้งแมรี่เสียหายหนักจนไม่สามารถเดินเรือต่อได้",
            "โรบินยอมมอบตัวกับ CP9 เพื่อปกป้องพวกพ้อง",
        ],
    },
    "enies_lobby": {
        "joined_crew": ["franky"],
        "deaths": [],
        "bounty_milestone": "ลูฟี่ ฿ 300 ล้าน • ทั้งกลุ่มมีค่าหัวครบทุกคนเป็นครั้งแรก!",
        "turning_points": [
            "ประกาศสงครามกับรัฐบาลโลกด้วยการยิงธงรัฐบาลโลกทิ้ง",
            "ลูฟี่เปิดตัว Gear 2 & Gear 3 โค่นร็อบ ลุจจิ",
            "ได้เรือเทาซันด์ซันนี่ และแฟรงกี้ขึ้นเรือเป็นช่างต่อเรือ",
        ],
    },
    "thriller_bark": {
        "joined_crew": ["brook"],
        "deaths": [],
        "bounty_milestone": "ไม่มีการปรับค่าหัว (รัฐบาลโลกปิดข่าว)",
        "turning_points": [
            "บรู๊คขึ้นเรือเป็นนักดนตรีคนที่ 8",
            "โซโลรับความเจ็บปวดทั้งหมดของลูฟี่จากคุมะ ('ไม่มีอะไรเกิดขึ้น')",
        ],
    },
    "sabaody": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "เปิดตัว 11 ซูเปอร์โนวา (ลูฟี่, ลอว์, คิด, บอนนี่ ฯลฯ)",
        "turning_points": [
            "ลูฟี่ต่อยเผ่ามังกรฟ้า ปลุกพลเอกคิซารุบุกเกาะ",
            "คุมะส่งกลุ่มหมวกฟางกระจัดกระจายไปคนละทิศเพื่อช่วยชีวิต",
        ],
    },
    "amazon_lily": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ไม่มีการปรับค่าหัว",
        "turning_points": [
            "ลูฟี่ได้ใจเจ็ดเทพฯ โบอา แฮนค็อก และลอบเข้าคุกอิมเพลล์ดาวน์",
        ],
    },
    "impel_down": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "หนวดดำบุกอิมเพลล์ดาวน์ ชิงตัวชิริวและนักโทษระดับ 6",
        "turning_points": [
            "ลูฟี่ร่วมมือกับจินเบ อิวานคอฟ บากี้ และคร็อกโคไดล์ แหกคุกนรก",
        ],
    },
    "marineford": {
        "joined_crew": [],
        "deaths": ["ace", "edward_newgate"],
        "bounty_milestone": "ลูฟี่ค่าหัวเพิ่มเป็น ฿ 400 ล้าน เบรีหลังจบสงคราม",
        "turning_points": [
            "เอสและหนวดขาวเสียชีวิต ปิดฉากยุคเก่าของโจรสลัด",
            "หนวดดำชิงพลังผลสั่นสะเทือนมาครอบครองเป็น 2 ผลปีศาจ",
            "แชงค์สปรากฏตัวหยุดสงคราม • กลุ่มหมวกฟางตกลงฝึกวิชา 2 ปี",
        ],
    },
    "fishman_island": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "กลุ่มหมวกฟางรวมตัวหลัง 2 ปี พร้อมฮาคิเต็มรูปแบบ",
        "turning_points": [
            "เปิดเผยอาวุธโบราณ 'โพไซดอน' (เจ้าหญิงชิราโฮชิ)",
            "ลูฟี่ชวนจินเบขึ้นเรือ (จินเบรับปากจะตามไปสมทบภายหลัง)",
        ],
    },
    "punk_hazard": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ลอว์ได้เป็นเจ็ดเทพโจรสลัด ก่อนประกาศพันธมิตรกับลูฟี่",
        "turning_points": [
            "ก่อตั้งพันธมิตรโจรสลัด ลูฟี่-ลอว์ เป้าหมายโค่น 4 จักรพรรดิไคโด",
            "พบโคสึกิ โมโมโนะสุเกะ",
        ],
    },
    "dressrosa": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ลูฟี่ ฿ 500 ล้าน • ลอว์ ฿ 500 ล้าน • ซาโบ้ ฿ 602 ล้าน",
        "turning_points": [
            "ซาโบ้ยังมีชีวิตอยู่! และสืบทอดผลเมระ เมระ ต่อจากเอส",
            "ลูฟี่เปิดตัว Gear 4 โค่นโดฟลามิงโก้",
            "ก่อตั้ง 'กองเรือใหญ่หมวกฟาง' 5,600 คน",
        ],
    },
    "zou": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ไม่มีการปรับค่าหัว",
        "turning_points": [
            "เปิดเผยความลับของ 'โรดโพเนกลีฟ' สีแดง 4 ก้อนสู่เกาะสุดท้ายราฟเทล",
            "ซันจิถูกบังคับไปแต่งงานที่เกาะโฮลเค้ก",
        ],
    },
    "wholecakeisland": {
        "joined_crew": ["Jinbe"],
        "deaths": [],
        "bounty_milestone": "ลูฟี่พุ่งเป็น ฿ 1.5 พันล้าน เบรี (ถูกขนานนามว่า 'จักรพรรดิคนที่ 5')",
        "turning_points": [
            "จินเบประกาศลาออกจากกลุ่มบิ๊กมัมและขึ้นเรือหมวกฟางอย่างเป็นทางการ",
            "ลูฟี่ดวลชนะคาตาคุริและพัฒนาฮาคิสังเกตมองเห็นอนาคต",
        ],
    },
    "levely": {
        "joined_crew": [],
        "deaths": [],
        "bounty_milestone": "ระบบ 7 เทพโจรสลัดถูกยกเลิกอย่างเป็นทางการ!",
        "turning_points": [
            "เผยโฉม 'ท่านอิม' ผู้ปกครองโลกตัวจริงบนบัลลังก์ว่างเปล่า",
            "เจ้าหญิงวีวี่หายตัวไปหลังเหตุการณ์ลอบสังหารคอบร้า",
        ],
    },
    "land_of_wano": {
        "joined_crew": [],
        "deaths": ["Kozuki_Oden"],
        "bounty_milestone": "ลูฟี่ ฿ 3 พันล้าน (ขึ้นเป็น 4 จักรพรรดิ!) • บากี้ขึ้นเป็น 4 จักรพรรดิ!",
        "turning_points": [
            "ลูฟี่ปลุกพลัง 'Gear 5 / เทพพระอาทิตย์นิกะ' โค่นไคโดสำเร็จ",
            "ลอว์และคิดร่วมมือโค่นบิ๊กมัม • จินเบสมทบกลุ่มหมวกฟางครบ 10 คน",
            "เปิดเผยโศกนาฏกรรมของโคสึกิ โอเด้ง และโมโมโนะสุเกะขึ้นเป็นโชกุน",
        ],
    },
    "egghead": {
        "joined_crew": [],
        "deaths": ["St_Jaygarcia_Saturn"],
        "bounty_milestone": "โลกปั่นป่วนจากการถ่ายทอดความจริงของ ดร. เวก้าพังค์",
        "turning_points": [
            "เวก้าพังค์เปิดเผยความลับว่าโลกกำลังจะจมลงใต้ทะเล",
            "เซนต์ แซทเทิร์น ถูกท่านอิมลงทัณฑ์จนเสียชีวิต และการ์ลิงขึ้นเป็น 5 ผู้เฒ่าแทน",
            "เปิดเผยอดีตอันแสนเศร้าของคุมะและบอนนี่",
        ],
    },
    "elbaph": {
        "joined_crew": [],
        "deaths": ["Harald"],
        "bounty_milestone": "กลุ่มหมวกฟางก้าวเข้าสู่เกาะคนยักษ์ในตำนาน",
        "turning_points": [
            "เผชิญหน้าเจ้าชายโลกิผู้ต้องคำสาป และตำนานกษัตริย์ฮาราลด์ในอดีต",
            "ภาคีอัศวินเทพ (นำโดยเซนต์ แชมร็อก) บุกรุกเอลบัฟ",
        ],
    },
}


def parse_bounty(bounty_jp: str) -> int:
    if not bounty_jp:
        return 0
    total = 0
    # e.g. "30億ベリー", "11億1100万ベリー", "55億6480万ベリー", "1000ベリー"
    m_oku = re.search(r"(\d+)\s*億", bounty_jp)
    m_man = re.search(r"(\d+)\s*万", bounty_jp)
    if m_oku:
        total += int(m_oku.group(1)) * 100_000_000
    if m_man:
        total += int(m_man.group(1)) * 10_000
    if not m_oku and not m_man:
        m_num = re.search(r"(\d+)", bounty_jp.replace(",", ""))
        if m_num:
            total = int(m_num.group(1))
    return total


def main():
    with open("/Users/subhibhat/Desktop/onepiece/data/raw_official.json", encoding="utf-8") as f:
        raw = json.load(f)

    chars_out = []
    valid_slugs = set()
    for c in raw["characters"]:
        slug = c["slug"]
        valid_slugs.add(slug)
        meta = CHAR_META.get(slug, (c["name_jp"], slug, "allies_kingdoms", "alive", "", ""))
        name_th, name_en, faction, status, role_th, summary_th = meta
        bounty_num = parse_bounty(c.get("bounty_jp", ""))
        df_jp = c.get("devil_fruit_jp", "")
        orig_jp = c.get("origin_jp", "")

        # Prefer local cached images if available
        local_main = None
        local_face = None
        for ext in (".jpg", ".png", ".jpeg", ".webp"):
            if os.path.exists(f"/Users/subhibhat/Desktop/onepiece/web/assets/chars/{slug}_main{ext}"):
                local_main = f"assets/chars/{slug}_main{ext}"
            if os.path.exists(f"/Users/subhibhat/Desktop/onepiece/web/assets/chars/{slug}_face{ext}"):
                local_face = f"assets/chars/{slug}_face{ext}"

        chars_out.append({
            **c,
            "image_url": local_main or c.get("image_url", ""),
            "face_url": local_face or local_main or c.get("face_url", ""),
            "name_th": name_th,
            "name_en": name_en,
            "faction": faction,
            "status": status,
            "role_th": role_th,
            "summary_th": summary_th,
            "bounty_num": bounty_num,
            "devil_fruit_th": DEVIL_FRUIT_TH.get(df_jp, df_jp) if df_jp else "ไม่มี / ไม่เปิดเผย",
            "age_th": to_age_th(c.get("age_jp", "")),
            "birthday_th": to_birthday_th(c.get("birthday_jp", "")),
            "height_th": to_height_th(c.get("height_jp", "")),
            "origin_th": ORIGIN_TH.get(orig_jp, orig_jp) if orig_jp else "-",
        })

    links_out = []
    for src, tgt, rtype, label in RELATIONSHIPS:
        if src in valid_slugs and tgt in valid_slugs:
            links_out.append({
                "source": src,
                "target": tgt,
                "type": rtype,
                "label": label,
            })

    stories_out = []
    for s in raw["stories"]:
        slug = s["slug"]
        title_th, saga_th, summary_th, key_chars = STORY_META.get(slug, (s["title_jp"], "", "", []))
        local_story = None
        for ext in (".png", ".jpg", ".jpeg", ".webp"):
            if os.path.exists(f"/Users/subhibhat/Desktop/onepiece/web/assets/stories/{slug}{ext}"):
                local_story = f"assets/stories/{slug}{ext}"
                break
        ev = ARC_EVENTS.get(slug, {})
        stories_out.append({
            **s,
            "image_url": local_story or s.get("image_url", ""),
            "title_th": title_th,
            "saga_th": saga_th,
            "summary_th": summary_th,
            "key_characters": [k for k in key_chars if k in valid_slugs],
            "joined_crew": [k for k in ev.get("joined_crew", []) if k in valid_slugs],
            "deaths": [k for k in ev.get("deaths", []) if k in valid_slugs],
            "bounty_milestone": ev.get("bounty_milestone", ""),
            "turning_points": ev.get("turning_points", []),
        })

    dataset = {
        "source": "https://one-piece.com/",
        "factions": FACTIONS,
        "characters": chars_out,
        "relationships": links_out,
        "stories": stories_out,
    }

    for out_path in (
        "/Users/subhibhat/Desktop/onepiece/web/data.json",
        "/Users/subhibhat/Desktop/onepiece/app/public/data.json",
    ):
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(dataset, f, ensure_ascii=False, indent=2)

    print(f"Built dataset: {len(chars_out)} chars, {len(links_out)} relationships, {len(stories_out)} stories")


if __name__ == "__main__":
    main()
