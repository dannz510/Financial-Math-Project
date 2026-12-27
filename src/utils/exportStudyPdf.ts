import {
  CALC_CHALLENGES,
  CASE_STUDIES,
  QUIZ_QUESTIONS,
} from '../data/knowledgeCatalog.ts';
import {
  calculateAnhHungScenario,
  formatVND,
  generateLoanSchedule,
  calculateFormula,
} from '../engines/financialEngine.ts';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function exportFullStudyPdf(): Promise<void> {
  const anhHung = calculateAnhHungScenario();
  const loan = generateLoanSchedule(500_000_000, 7.4, 60);
  const pvAnnual = calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 1, t: 2 });
  const pvMonth = calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 12, t: 2 });
  const today = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const quizHtml = QUIZ_QUESTIONS.map(
    (q, i) => `
      <div class="qa-card">
        <div class="qa-meta">Câu ${i + 1} · ${escapeHtml(q.chapter)} (+${q.xp} XP)</div>
        <div class="qa-q">${escapeHtml(q.prompt)}</div>
        <ol type="A" class="qa-opts">
          ${q.options.map((opt, idx) => `<li class="${idx === q.correctIndex ? 'correct' : ''}">${escapeHtml(opt)}${idx === q.correctIndex ? ' ✓' : ''}</li>`).join('')}
        </ol>
        <div class="qa-exp"><strong>Giải thích:</strong> ${escapeHtml(q.explanation)}</div>
      </div>`,
  ).join('');

  const calcHtml = CALC_CHALLENGES.map(
    (c, i) => `
      <div class="qa-card">
        <div class="qa-meta">Bài toán ${i + 1} · ${escapeHtml(c.chapter)} (+${c.xp} XP)</div>
        <div class="qa-q">${escapeHtml(c.prompt)}</div>
        <div class="qa-exp"><strong>Gợi ý công thức:</strong> <code>${escapeHtml(c.formulaHint)}</code></div>
        <div class="qa-ans"><strong>Đáp án chuẩn:</strong> ${c.expectedValue.toLocaleString('vi-VN')} ${escapeHtml(c.unit)} (dung sai ±${c.tolerance.toLocaleString('vi-VN')})</div>
      </div>`,
  ).join('');

  const caseHtml = CASE_STUDIES.map(
    (cs, i) => `
      <div class="qa-card">
        <div class="qa-meta">Tình huống ${i + 1} (+${cs.xp} XP)</div>
        <div class="qa-q">${escapeHtml(cs.title)}</div>
        <p>${escapeHtml(cs.scenario)}</p>
        <div class="qa-exp"><strong>Tiêu chí chấm:</strong> ${escapeHtml(cs.rubricGuide)}</div>
      </div>`,
  ).join('');

  const logoUrl = `${window.location.origin}/assets/aistudio/image_4c80e60e.png`;
  const ngheAnProblemUrl = `${window.location.origin}/assets/aistudio/image_d6dd8fc2.png`;
  const timelineUrl = `${window.location.origin}/assets/aistudio/image_2e0eb888.png`;

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>FinMath 12 — Tài liệu & Đáp án Chuyên đề Toán Tài Chính</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Be Vietnam Pro", "Segoe UI", Arial, sans-serif;
      color: #161b18;
      line-height: 1.55;
      margin: 0;
      padding: 0;
      font-size: 12px;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      border-bottom: 3px solid #1b5e4a;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .logo { width: 68px; height: 68px; object-fit: contain; }
    .banner {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #1b5e4a;
      margin: 0;
    }
    .sub { font-size: 11px; color: #526058; margin-top: 3px; }
    h1 { font-size: 22px; margin: 14px 0 6px; color: #0f3d2f; }
    h2 {
      font-size: 15px;
      margin: 18px 0 8px;
      padding: 5px 10px;
      background: #e9f2ee;
      border-left: 4px solid #1b5e4a;
      color: #0f3d2f;
    }
    h3 { font-size: 13px; margin: 12px 0 4px; color: #1b5e4a; }
    .formula-box {
      background: #f6f7f4;
      border: 1px solid #d5ddd8;
      border-radius: 6px;
      padding: 8px 12px;
      margin: 6px 0 10px;
      font-family: "Consolas", monospace;
      font-size: 12px;
    }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 11px; }
    th, td { border: 1px solid #cfd8d2; padding: 5px 7px; text-align: left; }
    th { background: #eff4f1; font-weight: 700; }
    .qa-card {
      border: 1px solid #d5ddd8;
      border-radius: 7px;
      padding: 9px 11px;
      margin-bottom: 8px;
      page-break-inside: avoid;
    }
    .qa-meta { font-size: 10px; color: #5c6c64; text-transform: uppercase; font-weight: 700; }
    .qa-q { font-weight: 700; margin: 3px 0; }
    .qa-opts { margin: 4px 0 4px 18px; padding: 0; }
    .qa-opts li.correct { color: #14532d; font-weight: 700; }
    .qa-exp { font-size: 11px; color: #334139; margin-top: 3px; }
    .qa-ans { font-size: 11.5px; color: #0f5132; margin-top: 3px; }
    .img-ref { max-width: 100%; border: 1px solid #d5ddd8; border-radius: 6px; margin: 6px 0; }
    .footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #cfd8d2;
      font-size: 10.5px;
      color: #5c6c64;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <img src="${logoUrl}" class="logo" alt="Logo THPT Châu Thành" />
    <div>
      <div class="banner">"NO PAIN - NO GAIN" — MR.AN</div>
      <div class="sub">Trường THPT Châu Thành · TP. Hồ Chí Minh · Lớp 12A1 — Nhóm 03</div>
      <div class="sub">Tác giả web: <strong>Bùi Anh Đức</strong> · Ngày xuất bản: ${today}</div>
    </div>
  </div>

  <h1>CHUYÊN ĐỀ TOÁN TÀI CHÍNH LỚP 12 — TỔNG HỢP LÝ THUYẾT, BÀI TẬP & ĐÁP ÁN</h1>

  <h2>I. BÀI 5 — TIỀN TỆ, LÃI SUẤT VÀ LẠM PHÁT</h2>
  <div class="formula-box">
    • Lãi đơn: A = P(1 + r·t) &nbsp;|&nbsp; Lãi kép: A = P(1 + r/n)^(n·t) &nbsp;|&nbsp; Liên tục: A = P·e^(r·t)<br/>
    • Gửi định kỳ đầu tháng: T = (A / i) · [(1 + i)^n − 1] · (1 + i)<br/>
    • Sức mua SGK: A = P(1 − g)^n &nbsp;|&nbsp; Chiết khấu chính xác: PV = P / (1 + g)^n &nbsp;|&nbsp; Fisher: r_real = (r − g)/(1 + g)
  </div>
  <table>
    <tr><th>Ký hiệu</th><th>Ý nghĩa</th><th>Đơn vị</th></tr>
    <tr><td>P</td><td>Vốn gốc ban đầu</td><td>₫</td></tr>
    <tr><td>A / T</td><td>Tổng giá trị (gốc + lãi) cuối kỳ</td><td>₫</td></tr>
    <tr><td>r</td><td>Lãi suất danh nghĩa năm</td><td>%/năm</td></tr>
    <tr><td>n</td><td>Số kỳ ghép lãi mỗi năm (1, 2, 4, 12, 365)</td><td>kỳ/năm</td></tr>
    <tr><td>t</td><td>Thời gian gửi tiền</td><td>năm</td></tr>
    <tr><td>g</td><td>Tỷ lệ lạm phát (CPI) bình quân năm</td><td>%/năm</td></tr>
  </table>

  <h3>Đề Thi Thử Lần 2 — Sở GD&ĐT Nghệ An (Câu 5: Anh Hùng)</h3>
  <img src="${ngheAnProblemUrl}" class="img-ref" alt="Đề Sở GD&ĐT Nghệ An Câu 5" />
  <img src="${timelineUrl}" class="img-ref" alt="Sơ đồ trục thời gian Anh Hùng" />
  <div class="formula-box">
    • A = 10.000.000 ₫/tháng (gửi đầu kỳ); i₁ = 4%/12 = 1/300; i₂ = 5%/12 = 1/240<br/>
    • Giai đoạn 1 (12 tháng đầu): T₁₂ = ${formatVND(anhHung.stage1End)}<br/>
    • Giai đoạn 2 (đầu tháng 25): T₂₅ = T₁₂(1 + i₂)^12 + 10tr·[(1 + i₂)^12 − 1]/i₂·(1 + i₂) = <strong>${formatVND(anhHung.stage2End)}</strong><br/>
    • Làm tròn đến hàng triệu đồng: <strong>252 triệu đồng</strong> (Tổng tiền lãi: ${formatVND(anhHung.totalInterest)}).
  </div>

  <h2>II. BÀI 6 — TÍN DỤNG, THẺ VÀ KHOẢN VAY</h2>
  <div class="formula-box">
    • Khoản trả góp đều hàng tháng: M = V · i / [1 − (1 + i)^(−n)]<br/>
    • Ví dụ đề mẫu ô tô V = 500.000.000 ₫, r = 7,4%/năm (i = 0,074/12), n = 60 tháng:<br/>
      ⇒ M = <strong>${formatVND(loan.monthlyPayment)}/tháng</strong> · Tổng lãi phải trả: ${formatVND(loan.totalInterest)}
  </div>
  <table>
    <tr><th>Ký hiệu</th><th>Ý nghĩa</th><th>Đơn vị</th></tr>
    <tr><td>M</td><td>Tiền phải trả cố định mỗi tháng (gồm gốc + lãi)</td><td>₫/tháng</td></tr>
    <tr><td>V</td><td>Số tiền vay gốc ban đầu</td><td>₫</td></tr>
    <tr><td>i</td><td>Lãi suất theo tháng (i = r / 12)</td><td>%/tháng</td></tr>
    <tr><td>n</td><td>Tổng số tháng trả góp</td><td>tháng</td></tr>
  </table>

  <h2>III. BÀI 7 — ĐẦU TƯ, GIÁ TRỊ HIỆN TẠI (PV) & QUỸ LỚP 12A1</h2>
  <div class="formula-box">
    • Giá trị hiện tại (PV): P = A · (1 + r/n)^(−n·t)<br/>
    • Mục tiêu A = 100.000.000 ₫ sau 2 năm, r = 6%/năm:<br/>
      ⇒ Ghép năm (n = 1): <strong>${formatVND(pvAnnual.primaryValue)}</strong> &nbsp;|&nbsp; Ghép tháng (n = 12): <strong>${formatVND(pvMonth.primaryValue)}</strong><br/>
    • Quỹ lớp 12A1 HK I (2026–2027): Tổng thu 12.500.000 ₫ − Tổng chi 3.550.000 ₫ = <strong>8.950.000 ₫</strong>
  </div>

  <h2>IV. CÂU HỎI TRẮC NGHIỆM & ĐÁP ÁN</h2>
  ${quizHtml}

  <h2>V. BÀI TẬP TÍNH TOÁN & ĐÁP ÁN CHUẨN</h2>
  ${calcHtml}

  <h2>VI. TÌNH HUỐNG THỰC TẾ & TIÊU CHÍ CHẤM</h2>
  ${caseHtml}

  <div class="footer">
    <span>FinMath 12 · Trường THPT Châu Thành — TP. Hồ Chí Minh</span>
    <span>Tác giả: Bùi Anh Đức · Lớp 12A1 — Nhóm 03</span>
  </div>
</body>
</html>`;

  const host = document.createElement('div');
  host.id = 'finmath-pdf-render-host';
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = '794px';
  host.style.background = '#ffffff';
  host.style.zIndex = '-1';
  host.innerHTML = html;
  document.body.appendChild(host);

  try {
    await document.fonts.ready;
    const images = Array.from(host.querySelectorAll('img'));
    await Promise.all(images.map((image) => image.complete
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          image.onload = () => resolve();
          image.onerror = () => resolve();
        })));

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const canvas = await html2canvas(host, {
      useCORS: true,
      scale: 2,
      backgroundColor: '#ffffff',
      windowWidth: 794,
      logging: false,
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageWidth = pageWidth;
    const pagePixelHeight = Math.floor((canvas.width * pageHeight) / pageWidth);
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    pageCanvas.height = pagePixelHeight;
    const ctx = pageCanvas.getContext('2d');

    let renderedHeight = 0;
    let pageIndex = 0;
    while (renderedHeight < canvas.height && ctx) {
      const remaining = canvas.height - renderedHeight;
      pageCanvas.height = Math.min(pagePixelHeight, remaining);
      ctx.clearRect(0, 0, pageCanvas.width, pageCanvas.height);
      ctx.drawImage(canvas, 0, renderedHeight, canvas.width, pageCanvas.height, 0, 0, canvas.width, pageCanvas.height);
      const image = pageCanvas.toDataURL('image/jpeg', 0.92);
      if (pageIndex > 0) pdf.addPage();
      const sliceHeight = (pageCanvas.height * pageWidth) / pageCanvas.width;
      pdf.addImage(image, 'JPEG', 0, 0, pageWidth, Math.min(pageHeight, sliceHeight), undefined, 'FAST');
      renderedHeight += pageCanvas.height;
      pageIndex += 1;
    }

    pdf.save('FinMath-12-Chuyen-De-Toan-Tai-Chinh.pdf');
  } finally {
    host.remove();
  }
}
