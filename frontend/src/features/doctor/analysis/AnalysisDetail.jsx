import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import html2pdf from "html2pdf.js";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { getAnalysisById } from "../../../services/analysisService";
import styles from "./AnalysisDetail.module.css";

const AnalysisDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const reportRef = useRef(null);

  const routerAnalysis = location.state?.analysis || null;

  const [analysis, setAnalysis] = useState(routerAnalysis);
  const [loading, setLoading] = useState(!routerAnalysis);
  const [error, setError] = useState("");
  const [transparentMask, setTransparentMask] = useState(null);
  const [generatedOverlay, setGeneratedOverlay] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    if (routerAnalysis) return;

    const loadAnalysis = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAnalysisById(id);

        if (data.basarili) {
          setAnalysis(data.analiz);
        } else {
          setError(data.mesaj || "Analiz bilgileri bulunamadı.");
        }
      } catch (err) {
        console.error("Analiz detay yükleme hatası:", err);
        setError(
          err.response?.data?.mesaj ||
            err.message ||
            "Analiz bilgileri yüklenirken bir hata oluştu.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadAnalysis();
  }, [id, routerAnalysis]);

  useEffect(() => {
    if (!analysis) {
      setTransparentMask(null);
      return;
    }

    const result = analysis.result;

    const maskSource =
      analysis.processedMask ||
      analysis.mask_image ||
      (result?.maske_base64
        ? `data:image/png;base64,${result.maske_base64}`
        : null);

    if (!maskSource) {
      setTransparentMask(null);
      return;
    }

    if (analysis.processedMask) {
      setTransparentMask(analysis.processedMask);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i] < 30 && data[i + 1] < 30 && data[i + 2] < 30) {
            data[i + 3] = 0;
          }
        }

        ctx.putImageData(imageData, 0, 0);
        setTransparentMask(canvas.toDataURL("image/png"));
      } catch (err) {
        console.error("Maske işleme hatası:", err);
        setTransparentMask(maskSource);
      }
    };

    img.onerror = () => setTransparentMask(maskSource);
    img.src = maskSource;
  }, [analysis]);

  useEffect(() => {
    if (!analysis || !transparentMask) {
      setGeneratedOverlay(null);
      return;
    }

    if (analysis.overlayImage) {
      setGeneratedOverlay(analysis.overlayImage);
      return;
    }

    if (analysis.overlay_image) {
      setGeneratedOverlay(analysis.overlay_image);
      return;
    }

    const originalSource = analysis.preview || analysis.original_image || null;

    if (!originalSource) {
      setGeneratedOverlay(null);
      return;
    }

    const baseImage = new Image();
    const maskImage = new Image();

    baseImage.crossOrigin = "anonymous";
    maskImage.crossOrigin = "anonymous";

    baseImage.onload = () => {
      maskImage.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");

          canvas.width = baseImage.naturalWidth || baseImage.width;
          canvas.height = baseImage.naturalHeight || baseImage.height;

          ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 0.55;
          ctx.drawImage(maskImage, 0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 1;

          setGeneratedOverlay(canvas.toDataURL("image/png"));
        } catch (err) {
          console.error("Örtüşme oluşturma hatası:", err);
          setGeneratedOverlay(null);
        }
      };

      maskImage.onerror = () => setGeneratedOverlay(null);
      maskImage.src = transparentMask;
    };

    baseImage.onerror = () => setGeneratedOverlay(null);
    baseImage.src = originalSource;
  }, [analysis, transparentMask]);

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleString("tr-TR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getOrganLabel = (organ) => {
    if (organ === "beyin") return "Beyin";
    if (organ === "bobrek") return "Böbrek";
    return organ || "-";
  };

  const getModelLabel = (model) => {
    if (model === "unet") return "U-Net";
    if (model === "unet_plus") return "U-Net++";
    return model || "-";
  };

  const getStatusLabel = (status) => {
    const statuses = {
      bekliyor: "Bekliyor",
      tamamlandi: "Tamamlandı",
      onaylandi: "Onaylandı",
    };

    return statuses[status] || status || "-";
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;

    try {
      setPdfLoading(true);

      await html2pdf()
        .set({
          margin: 8,
          filename: `PathoVision_Analiz_${analysis.id || id}.pdf`,
          image: {
            type: "jpeg",
            quality: 0.98,
          },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
          pagebreak: {
            mode: ["css", "legacy"],
          },
        })
        .from(reportRef.current)
        .save();
    } catch (err) {
      console.error("PDF oluşturma hatası:", err);
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Analiz Detayı">
        <div className={styles.stateCard}>
          <div className={styles.spinner} />
          <h2>Analiz yükleniyor...</h2>
          <p>Analiz #{id} bilgileri getiriliyor.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !analysis) {
    return (
      <DashboardLayout title="Analiz Detayı">
        <div className={styles.stateCard}>
          <div className={styles.errorIcon}>!</div>
          <h2>Analiz bilgisi bulunamadı</h2>
          <p>{error || `Analiz #${id} bilgileri bulunamadı.`}</p>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => navigate("/analyze")}
          >
            Analizlere Dön
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const analysisId = analysis.id || id;
  const analysisMetrics =
    analysis.metrikler || analysis.result?.metrikler || {};
  const hastaTc = analysis.tcKimlik || analysis.tc_kimlik || "-";
  const originalImage = analysis.preview || analysis.original_image || null;

  const segmentationImage =
    transparentMask ||
    analysis.processedMask ||
    analysis.mask_image ||
    (analysis.result?.maske_base64
      ? `data:image/png;base64,${analysis.result.maske_base64}`
      : null);

  const combinedImage =
    generatedOverlay || analysis.overlayImage || analysis.overlay_image || null;

  const doctorNote = analysis.doktorNotu || analysis.doktor_notu || "";
  const dateValue =
    analysis.tarih ||
    analysis.created_at ||
    analysis.olusturulma_tarihi ||
    null;

  const analysisDate = formatDate(dateValue);
  const analysisNumber = `PV-A-${String(analysisId).padStart(6, "0")}`;

  return (
    <DashboardLayout title="Analiz Detayı">
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.backButton}
            onClick={() => navigate("/analyze")}
          >
            ← Analizlere Dön
          </button>

          <button
            type="button"
            className={styles.downloadButton}
            onClick={handleDownloadPdf}
            disabled={pdfLoading}
          >
            {pdfLoading ? "PDF Hazırlanıyor..." : "PDF İndir"}
          </button>
        </div>

        <article ref={reportRef} className={styles.document}>
          <header className={styles.documentHeader}>
            <div className={styles.brand}>
              <img src="/logo_pathovision.png" alt="PathoVision" />

              <div>
                <strong>PATHOVISION</strong>
                <span>Medikal Görüntüleme Sistemi</span>
              </div>
            </div>

            <div className={styles.headerTitle}>
              <h1>TIBBİ GÖRÜNTÜLEME VE YAPAY ZEKÂ ANALİZ RAPORU</h1>
              <p>Görüntüleme ve analiz sonuçları</p>
            </div>
          </header>

          <div className={styles.documentMeta}>
            <div>
              <span>Analiz No</span>
              <strong>{analysisNumber}</strong>
            </div>

            <div>
              <span>Hasta Kayıt No</span>
              <strong>{analysis.hasta_id ?? "-"}</strong>
            </div>

            <div>
              <span>Analiz Tarihi</span>
              <strong>{analysisDate}</strong>
            </div>
          </div>

          <section className={styles.reportSection}>
            <h2 className={styles.sectionTitle}>HASTA BİLGİLERİ</h2>

            <table className={styles.infoTable}>
              <tbody>
                <tr>
                  <th>T.C. Kimlik Numarası</th>
                  <td>{hastaTc}</td>
                  <th>Hasta Kayıt No</th>
                  <td>{analysis.hasta_id ?? "-"}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className={styles.reportSection}>
            <h2 className={styles.sectionTitle}>İNCELEME BİLGİLERİ</h2>

            <table className={styles.infoTable}>
              <tbody>
                <tr>
                  <th>Analiz Adı</th>
                  <td>{analysis.analiz_adi || `Analiz #${analysisId}`}</td>
                  <th>İncelenen Organ</th>
                  <td>{getOrganLabel(analysis.organ)}</td>
                </tr>

                <tr>
                  <th>Yapay Zekâ Modeli</th>
                  <td>{getModelLabel(analysis.model)}</td>
                  <th>Analiz Durumu</th>
                  <td>{getStatusLabel(analysis.durum)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className={styles.reportSection}>
            <h2 className={styles.sectionTitle}>GÖRÜNTÜLEME BULGULARI</h2>

            <div className={styles.imageGrid}>
              <div className={styles.imageBox}>
                <h3 className={styles.imageTitle}>Orijinal MR</h3>
                <div className={styles.imageContent}>
                  {originalImage ? (
                    <img src={originalImage} alt="Orijinal MR" />
                  ) : (
                    <span>Görüntü bulunamadı</span>
                  )}
                </div>
              </div>

              <div className={styles.imageBox}>
                <h3 className={styles.imageTitle}>AI Segmentasyonu</h3>
                <div className={styles.imageContent}>
                  {segmentationImage ? (
                    <img src={segmentationImage} alt="AI Segmentasyonu" />
                  ) : (
                    <span>Segmentasyon görüntüsü bulunamadı</span>
                  )}
                </div>
              </div>

              <div className={styles.imageBox}>
                <h3 className={styles.imageTitle}>MR + AI Örtüşmesi</h3>
                <div className={styles.imageContent}>
                  {combinedImage ? (
                    <img src={combinedImage} alt="MR ve AI örtüşmesi" />
                  ) : (
                    <span>Örtüşme görüntüsü hazırlanıyor...</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className={styles.reportSection}>
            <h2 className={styles.sectionTitle}>YAPAY ZEKÂ ÖLÇÜM SONUÇLARI</h2>

            <table className={styles.resultTable}>
              <thead>
                <tr>
                  <th>Parametre</th>
                  <th>Sonuç</th>
                  <th>Birim</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>Patoloji / Tümör Oranı</td>
                  <td>{analysisMetrics.patoloji_yuzdesi ?? "-"}</td>
                  <td>%</td>
                </tr>

                <tr>
                  <td>AI Güven Skoru</td>
                  <td>{analysisMetrics.guven_skoru ?? "-"}</td>
                  <td>%</td>
                </tr>

                <tr>
                  <td>Fiziksel Alan</td>
                  <td>{analysisMetrics.alan_mm2 ?? "-"}</td>
                  <td>mm²</td>
                </tr>

                <tr>
                  <td>Çevre Uzunluğu</td>
                  <td>{analysisMetrics.cevre_mm ?? "-"}</td>
                  <td>mm</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className={styles.reportSection}>
            <h2 className={styles.sectionTitle}>HEKİM DEĞERLENDİRMESİ</h2>

            <div className={styles.doctorNote}>
              {doctorNote.trim() ||
                "Bu analiz için hekim değerlendirmesi bulunmamaktadır."}
            </div>
          </section>

          <div className={styles.signatureArea}>
            <div>
              <span>Analiz Tarihi</span>
              <strong>{analysisDate}</strong>
            </div>

            <div className={styles.digitalApproval}>
              <strong>Dijital Analiz Kaydı</strong>
              <span>PathoVision sistemi üzerinden oluşturulmuştur.</span>
            </div>
          </div>

          <footer className={styles.documentFooter}>
            <p>
              Bu belge yapay zekâ destekli görüntüleme sonuçlarını içerir.
              Sonuçlar tek başına kesin tanı yerine geçmez; klinik karar
              sürecinde hekim değerlendirmesi esas alınmalıdır.
            </p>

            <div>
              PathoVision · Medikal Görüntüleme Sistemi · Analiz No:{" "}
              {analysisNumber}
            </div>
          </footer>
        </article>
      </div>
    </DashboardLayout>
  );
};

export default AnalysisDetail;
