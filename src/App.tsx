import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const DOC_TYPES = [
  { id: "prosjektbeskrivelse", label: "📋 Prosjektbeskrivelse" },
  { id: "artikkel", label: "📄 Vitenskapelig artikkel" },
  { id: "avhandling", label: "📚 Avhandling/kapittel" },
];

const METHOD_TYPES = [
  { id: "kvantitativ", label: "📊 Kvantitativ" },
  { id: "kvalitativ", label: "💬 Kvalitativ" },
  { id: "mixed", label: "🔀 Mixed methods" },
];

const TABS = [
  { id: "struktur", label: "📄 Struktur & Flyt" },
  { id: "metode", label: "🔬 Metode" },
  { id: "referanser", label: "📚 Referanser" },
  { id: "litteratur", label: "🔎 Litteratursøk" },
  { id: "krav", label: "✅ Kravsjekk" },
  { id: "phd", label: "🎓 PhD-spesifikt" },
];

// Calls our Express/Vercel proxy — the API key never touches the browser.
const callClaude = async (system: string, userMsg: string) => {
  const res = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, userMsg }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Server error");
  return data;
};

const getPrompts = (docType: string, methodType: string) => ({
  struktur: `Du er ekspert på akademisk skriving for psykologi ved UiO. Dokumenttype: ${docType}, Metode: ${methodType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "struktur_score": 85,
  "flyt_score": 78,
  "argumentasjon_score": 80,
  "struktur_vurdering": "kort vurdering",
  "flyt_vurdering": "kort vurdering",
  "argumentasjon_vurdering": "kort vurdering",
  "imrad_sjekk": {"intro": true, "metode": true, "resultater": false, "diskusjon": true},
  "seksjoner_henger_sammen": true,
  "sammenheng_kommentar": "kort kommentar",
  "forbedringer": ["punkt1","punkt2","punkt3"],
  "ordfordeling": [{"seksjon":"Navn","prosent":30}],
  "terminologi_funn": ["funn1","funn2"]
}
Bruk norsk.`,

  metode: `Du er ekspert på forskningsmetode i psykologi ved UiO. Dokumenttype: ${docType}, Metode: ${methodType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "metode_score": 80,
  "design_beskrevet": true,
  "design_kommentar": "kort",
  "utvalg_beskrevet": true,
  "utvalg_kommentar": "kort",
  "analyse_beskrevet": true,
  "analyse_kommentar": "kort",
  "reliabilitet_validitet": true,
  "reliabilitet_kommentar": "kort",
  "preregistrering_nevnt": false,
  "etikk_nevnt": true,
  "nsd_nevnt": false,
  "etikk_kommentar": "kort",
  "spesifikke_funn": ["funn1","funn2"],
  "forbedringer": ["forb1","forb2","forb3"]
}
Bruk norsk.`,

  referanser: `Du er ekspert på APA 7 referanser i psykologi. Dokumenttype: ${docType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "apa7_score": 85,
  "mangler_i_liste": ["ref1","ref2"],
  "mangler_i_tekst": ["ref1","ref2"],
  "stil_vurdering": "kort vurdering",
  "apa7_feil": ["feil1","feil2"],
  "doi_mangler": ["kilde1"],
  "forslag": ["forbedring1","forbedring2"]
}
Bruk norsk.`,

  litteratur: `Du er ekspert på psykologiforskning. Dokumenttype: ${docType}, Metode: ${methodType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "hovedtema": ["tema1","tema2"],
  "eksisterende_referanser": [{"tittel":"kort","relevans":"høy","kommentar":"kort"}],
  "manglende_temaer": ["tema1","tema2"],
  "anbefalte_søkeord": ["ord1","ord2","ord3","ord4"],
  "anbefalte_artikler": [{"tittel":"kort tittel","hvorfor":"kort begrunnelse"}],
  "pubmed_tips": ["søketips1","søketips2"]
}
Bruk norsk.`,

  krav: `Du er ekspert på NFR og psykologi UiO prosjektkrav. Dokumenttype: ${docType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "finansieringskilde": "NFR",
  "total_score": 72,
  "dekkede_krav": [{"krav":"navn","kommentar":"kort"}],
  "manglende_krav": [{"krav":"navn","kommentar":"kort"}],
  "delvis_dekkede": [{"krav":"navn","kommentar":"kort"}],
  "uio_krav": [{"krav":"navn","status":"ok","kommentar":"kort"}],
  "anbefaling": "kort anbefaling"
}
Bruk norsk.`,

  phd: `Du er ekspert på PhD-skriving i psykologi ved UiO. Dokumenttype: ${docType}, Metode: ${methodType}.
Returner KUN JSON, alle strenger maks 100 tegn, maks 4 elementer per liste:
{
  "originalitet_score": 75,
  "bidrag_tydelig": true,
  "bidrag_kommentar": "kort",
  "teoretisk_rammeverk": true,
  "rammeverk_kommentar": "kort",
  "forskningsgap_identifisert": true,
  "gap_kommentar": "kort",
  "hypoteser_tydelige": true,
  "hypotese_kommentar": "kort",
  "begrensninger_diskutert": false,
  "begrensninger_kommentar": "kort",
  "samfunnsrelevans": true,
  "relevans_kommentar": "kort",
  "forbedringer": ["forb1","forb2","forb3"]
}
Bruk norsk.`,
});

const ScoreBar = ({ score, label }: { score: number; label: string }) => (
  <div style={{ marginBottom: 10 }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 3 }}>
      <span>{label}</span>
      <span style={{ fontWeight: 600 }}>{score}/100</span>
    </div>
    <div style={{ background: "#e5e7eb", borderRadius: 99, height: 8 }}>
      <div
        style={{
          width: `${score}%`,
          height: 8,
          borderRadius: 99,
          background: score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444",
          transition: "width 0.8s ease",
        }}
      />
    </div>
  </div>
);

const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div
    style={{
      background: "#f9fafb",
      borderRadius: 12,
      padding: 18,
      border: "1px solid #e5e7eb",
      marginBottom: 14,
      ...style,
    }}
  >
    {children}
  </div>
);

const Tag = ({ text, color }: { text: string; color?: string }) => (
  <span
    style={{
      display: "inline-block",
      background: color || "#e0e7ff",
      color: "#3730a3",
      borderRadius: 6,
      padding: "2px 10px",
      fontSize: 12,
      marginRight: 6,
      marginBottom: 6,
    }}
  >
    {text}
  </span>
);

const Check = ({ ok, label, kommentar }: { ok: boolean; label: string; kommentar?: string }) => (
  <div style={{ marginBottom: 8 }}>
    <span style={{ fontSize: 13 }}>
      {ok ? "✅" : "❌"} <strong>{label}</strong>
    </span>
    {kommentar && (
      <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0 20px" }}>{kommentar}</p>
    )}
  </div>
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TabResult = Record<string, any>;

export default function App() {
  const [text, setText] = useState("");
  const [kravText, setKravText] = useState("");
  const [docType, setDocType] = useState("prosjektbeskrivelse");
  const [methodType, setMethodType] = useState("kvantitativ");
  const [activeTab, setActiveTab] = useState("struktur");
  const [results, setResults] = useState<Record<string, TabResult>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const analyze = async () => {
    if (!text.trim()) return;
    setLoading((l) => ({ ...l, [activeTab]: true }));
    try {
      const prompts = getPrompts(docType, methodType);
      const userMsg = kravText.trim()
        ? `KRAV/UTLYSNING:\n${kravText}\n\n---\n\nDOKUMENT SOM SKAL ANALYSERES:\n${text}`
        : text;
      const r = await callClaude(prompts[activeTab as keyof ReturnType<typeof getPrompts>], userMsg);
      setResults((prev) => ({ ...prev, [activeTab]: r }));
    } catch (e) {
      setResults((prev) => ({
        ...prev,
        [activeTab]: { error: `Feil: ${e instanceof Error ? e.message : String(e)}` },
      }));
    }
    setLoading((l) => ({ ...l, [activeTab]: false }));
  };

  const r = results[activeTab];

  const renderResult = () => {
    if (!r) return null;
    if (r.error) return <p style={{ color: "#ef4444" }}>{r.error}</p>;

    if (activeTab === "struktur")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>📊 Scorer</h3>
            <ScoreBar score={r.struktur_score} label="Struktur" />
            <ScoreBar score={r.flyt_score} label="Tekstflyt" />
            <ScoreBar score={r.argumentasjon_score} label="Argumentasjon" />
          </Card>
          {r.imrad_sjekk && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 10 }}>🔬 IMRAD-sjekk</h3>
              <Check ok={r.imrad_sjekk.intro} label="Introduksjon" />
              <Check ok={r.imrad_sjekk.metode} label="Metode" />
              <Check ok={r.imrad_sjekk.resultater} label="Resultater" />
              <Check ok={r.imrad_sjekk.diskusjon} label="Diskusjon" />
            </Card>
          )}
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🏗️ Struktur</h3>
            <p style={{ fontSize: 14 }}>{r.struktur_vurdering}</p>
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🌊 Flyt</h3>
            <p style={{ fontSize: 14 }}>{r.flyt_vurdering}</p>
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>💬 Argumentasjon</h3>
            <p style={{ fontSize: 14 }}>{r.argumentasjon_vurdering}</p>
          </Card>
          {r.terminologi_funn?.length > 0 && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>📝 Terminologi</h3>
              {r.terminologi_funn.map((f: string, i: number) => (
                <p key={i} style={{ fontSize: 13, color: "#dc2626" }}>
                  ⚠️ {f}
                </p>
              ))}
            </Card>
          )}
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>📏 Ordfordeling</h3>
            {r.ordfordeling?.map((s: { seksjon: string; prosent: number }, i: number) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    marginBottom: 3,
                  }}
                >
                  <span>{s.seksjon}</span>
                  <span style={{ fontWeight: 600 }}>{s.prosent}%</span>
                </div>
                <div style={{ background: "#e5e7eb", borderRadius: 99, height: 8 }}>
                  <div
                    style={{
                      width: `${s.prosent}%`,
                      height: 8,
                      borderRadius: 99,
                      background: `hsl(${(i * 47) % 360},65%,55%)`,
                      transition: "width 0.8s ease",
                    }}
                  />
                </div>
              </div>
            ))}
          </Card>
          <Card style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>💡 Forbedringer</h3>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {r.forbedringer?.map((f: string, i: number) => (
                <li key={i} style={{ fontSize: 14, marginBottom: 4 }}>
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        </>
      );

    if (activeTab === "metode")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>📊 Metodescore</h3>
            <ScoreBar score={r.metode_score} label="Metodekvalitet" />
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>🔍 Metodeelementer</h3>
            <Check ok={r.design_beskrevet} label="Forskningsdesign" kommentar={r.design_kommentar} />
            <Check
              ok={r.utvalg_beskrevet}
              label="Utvalg/rekruttering"
              kommentar={r.utvalg_kommentar}
            />
            <Check
              ok={r.analyse_beskrevet}
              label="Analysemetode"
              kommentar={r.analyse_kommentar}
            />
            <Check
              ok={r.reliabilitet_validitet}
              label="Reliabilitet/validitet"
              kommentar={r.reliabilitet_kommentar}
            />
            <Check
              ok={r.preregistrering_nevnt}
              label="Preregistrering"
              kommentar="Anbefalt i moderne psykologiforskning"
            />
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>⚖️ Etikk</h3>
            <Check ok={r.etikk_nevnt} label="Etiske hensyn" kommentar={r.etikk_kommentar} />
            <Check
              ok={r.nsd_nevnt}
              label="NSD-melding nevnt"
              kommentar="Påkrevd for psykologistudier med persondata"
            />
          </Card>
          {r.spesifikke_funn?.length > 0 && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>⚠️ Spesifikke funn</h3>
              {r.spesifikke_funn.map((f: string, i: number) => (
                <p key={i} style={{ fontSize: 13, color: "#dc2626" }}>
                  • {f}
                </p>
              ))}
            </Card>
          )}
          <Card style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>💡 Forbedringer</h3>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {r.forbedringer?.map((f: string, i: number) => (
                <li key={i} style={{ fontSize: 14, marginBottom: 4 }}>
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        </>
      );

    if (activeTab === "referanser")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>📊 APA 7-score</h3>
            <ScoreBar score={r.apa7_score} label="APA 7 etterlevelse" />
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>📖 Referansestil</h3>
            <p style={{ fontSize: 14 }}>{r.stil_vurdering}</p>
          </Card>
          {r.mangler_i_liste?.length > 0 && (
            <Card style={{ border: "1px solid #fca5a5" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#dc2626" }}>
                ❌ Sitert i tekst, mangler i liste
              </h3>
              {r.mangler_i_liste.map((m: string, i: number) => (
                <p key={i} style={{ fontSize: 13, color: "#dc2626" }}>
                  • {m}
                </p>
              ))}
            </Card>
          )}
          {r.mangler_i_tekst?.length > 0 && (
            <Card style={{ border: "1px solid #fcd34d" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#b45309" }}>
                ⚠️ I listen, ikke sitert i tekst
              </h3>
              {r.mangler_i_tekst.map((m: string, i: number) => (
                <p key={i} style={{ fontSize: 13, color: "#b45309" }}>
                  • {m}
                </p>
              ))}
            </Card>
          )}
          {r.apa7_feil?.length > 0 && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🔧 APA 7-feil</h3>
              {r.apa7_feil.map((f: string, i: number) => (
                <p key={i} style={{ fontSize: 13, color: "#dc2626" }}>
                  • {f}
                </p>
              ))}
            </Card>
          )}
          {r.doi_mangler?.length > 0 && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🔗 Mangler DOI</h3>
              {r.doi_mangler.map((d: string, i: number) => (
                <p key={i} style={{ fontSize: 13 }}>
                  • {d}
                </p>
              ))}
            </Card>
          )}
        </>
      );

    if (activeTab === "litteratur")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🎯 Hovedtemaer</h3>
            <div>{r.hovedtema?.map((t: string, i: number) => <Tag key={i} text={t} />)}</div>
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>📋 Eksisterende referanser</h3>
            {r.eksisterende_referanser?.map(
              (e: { tittel: string; relevans: string; kommentar: string }, i: number) => (
                <div
                  key={i}
                  style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: 8, marginBottom: 8 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{e.tittel}</span>
                    <Tag
                      text={e.relevans}
                      color={
                        e.relevans === "høy"
                          ? "#dcfce7"
                          : e.relevans === "middels"
                          ? "#fef9c3"
                          : "#fee2e2"
                      }
                    />
                  </div>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "3px 0 0" }}>{e.kommentar}</p>
                </div>
              )
            )}
          </Card>
          {r.manglende_temaer?.length > 0 && (
            <Card style={{ border: "1px solid #fca5a5" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#dc2626" }}>
                ❌ Temaer som bør dekkes
              </h3>
              {r.manglende_temaer.map((m: string, i: number) => (
                <p key={i} style={{ fontSize: 13 }}>
                  • {m}
                </p>
              ))}
            </Card>
          )}
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🔎 Søkeord for PubMed/PsycINFO</h3>
            <div>
              {r.anbefalte_søkeord?.map((s: string, i: number) => (
                <Tag key={i} text={s} color="#e0f2fe" />
              ))}
            </div>
            {r.pubmed_tips?.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {r.pubmed_tips.map((t: string, i: number) => (
                  <p key={i} style={{ fontSize: 13, color: "#374151" }}>
                    💡 {t}
                  </p>
                ))}
              </div>
            )}
          </Card>
          <Card style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>📄 Anbefalte artikler å søke opp</h3>
            {r.anbefalte_artikler?.map(
              (a: { tittel: string; hvorfor: string }, i: number) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>📄 {a.tittel}</p>
                  <p style={{ fontSize: 12, color: "#3730a3", margin: "2px 0 0" }}>{a.hvorfor}</p>
                </div>
              )
            )}
          </Card>
        </>
      );

    if (activeTab === "krav")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>
              ✅ Kravoppfyllelse — {r.finansieringskilde}
            </h3>
            <ScoreBar score={r.total_score} label="Total score" />
          </Card>
          {r.dekkede_krav?.length > 0 && (
            <Card style={{ border: "1px solid #bbf7d0" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#15803d" }}>✅ Dekket</h3>
              {r.dekkede_krav.map((k: { krav: string; kommentar: string }, i: number) => (
                <div key={i} style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{k.krav}</span>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0" }}>{k.kommentar}</p>
                </div>
              ))}
            </Card>
          )}
          {r.delvis_dekkede?.length > 0 && (
            <Card style={{ border: "1px solid #fcd34d" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#b45309" }}>
                ⚠️ Delvis dekket
              </h3>
              {r.delvis_dekkede.map((k: { krav: string; kommentar: string }, i: number) => (
                <div key={i} style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{k.krav}</span>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0" }}>{k.kommentar}</p>
                </div>
              ))}
            </Card>
          )}
          {r.manglende_krav?.length > 0 && (
            <Card style={{ border: "1px solid #fca5a5" }}>
              <h3 style={{ fontWeight: 700, marginBottom: 8, color: "#dc2626" }}>❌ Mangler</h3>
              {r.manglende_krav.map((k: { krav: string; kommentar: string }, i: number) => (
                <div key={i} style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{k.krav}</span>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0" }}>{k.kommentar}</p>
                </div>
              ))}
            </Card>
          )}
          {r.uio_krav?.length > 0 && (
            <Card>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>🏛️ UiO-spesifikke krav</h3>
              {r.uio_krav.map(
                (k: { krav: string; status: string; kommentar: string }, i: number) => (
                  <div key={i} style={{ marginBottom: 6 }}>
                    <span style={{ fontSize: 13 }}>
                      {k.status === "ok" ? "✅" : "❌"} <strong>{k.krav}</strong>
                    </span>
                    <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0 20px" }}>
                      {k.kommentar}
                    </p>
                  </div>
                )
              )}
            </Card>
          )}
          <Card style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <h3 style={{ fontWeight: 700, marginBottom: 6 }}>💬 Anbefaling</h3>
            <p style={{ fontSize: 14, color: "#1e40af" }}>{r.anbefaling}</p>
          </Card>
        </>
      );

    if (activeTab === "phd")
      return (
        <>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>📊 Originalitetsscore</h3>
            <ScoreBar score={r.originalitet_score} label="Originalitet & bidrag" />
          </Card>
          <Card>
            <h3 style={{ fontWeight: 700, marginBottom: 10 }}>🎓 PhD-kriterier</h3>
            <Check ok={r.bidrag_tydelig} label="Vitenskapelig bidrag tydelig" kommentar={r.bidrag_kommentar} />
            <Check
              ok={r.teoretisk_rammeverk}
              label="Teoretisk rammeverk presentert"
              kommentar={r.rammeverk_kommentar}
            />
            <Check
              ok={r.forskningsgap_identifisert}
              label="Forskningsgap identifisert"
              kommentar={r.gap_kommentar}
            />
            <Check
              ok={r.hypoteser_tydelige}
              label="Hypoteser/forskningsspørsmål tydelige"
              kommentar={r.hypotese_kommentar}
            />
            <Check
              ok={r.begrensninger_diskutert}
              label="Begrensninger diskutert"
              kommentar={r.begrensninger_kommentar}
            />
            <Check
              ok={r.samfunnsrelevans}
              label="Samfunnsrelevans beskrevet"
              kommentar={r.relevans_kommentar}
            />
          </Card>
          <Card style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>💡 Forbedringer</h3>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {r.forbedringer?.map((f: string, i: number) => (
                <li key={i} style={{ fontSize: 14, marginBottom: 4 }}>
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        </>
      );
  };

  return (
    <div
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 740,
        margin: "0 auto",
        padding: 24,
        color: "#1f2937",
      }}
    >
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 2 }}>🎓 PhD Document Analyzer</h1>
      <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 20 }}>
        Psykologisk institutt, UiO — APA 7
      </p>

      {/* Doc type */}
      <div style={{ marginBottom: 12 }}>
        <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Dokumenttype</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {DOC_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setDocType(t.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                border: "none",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                background: docType === t.id ? "#4f46e5" : "#e5e7eb",
                color: docType === t.id ? "#fff" : "#374151",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Method type */}
      <div style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Metode</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {METHOD_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setMethodType(t.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                border: "none",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                background: methodType === t.id ? "#0891b2" : "#e5e7eb",
                color: methodType === t.id ? "#fff" : "#374151",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Lim inn tekst fra dokumentet ditt her..."
        style={{
          width: "100%",
          minHeight: 130,
          padding: 12,
          borderRadius: 10,
          border: "1.5px solid #d1d5db",
          fontSize: 14,
          resize: "vertical",
          boxSizing: "border-box",
          fontFamily: "inherit",
        }}
      />

      <div style={{ marginTop: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
          📋 Krav / utlysning{" "}
          <span style={{ fontWeight: 400, color: "#9ca3af" }}>(valgfritt)</span>
        </p>
        <p style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
          Lim inn NFR-utlysning, vurderingskriterier eller retningslinjer — verktøyet sjekker
          dokumentet ditt direkte opp mot disse.
        </p>
        <textarea
          value={kravText}
          onChange={(e) => setKravText(e.target.value)}
          placeholder="F.eks. NFR-utlysningstekst, vurderingskriterier, instituttets retningslinjer..."
          style={{
            width: "100%",
            minHeight: 90,
            padding: 12,
            borderRadius: 10,
            border: "1.5px solid #d1d5db",
            fontSize: 14,
            resize: "vertical",
            boxSizing: "border-box",
            fontFamily: "inherit",
            background: "#fffbeb",
          }}
        />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: "7px 12px",
              borderRadius: 8,
              border: "none",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              background: activeTab === t.id ? "#4f46e5" : "#e5e7eb",
              color: activeTab === t.id ? "#fff" : "#374151",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <button
        onClick={analyze}
        disabled={loading[activeTab] || !text.trim()}
        style={{
          marginTop: 12,
          padding: "10px 24px",
          background: loading[activeTab] ? "#9ca3af" : "#4f46e5",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontSize: 15,
          fontWeight: 600,
          cursor: loading[activeTab] ? "not-allowed" : "pointer",
          width: "100%",
        }}
      >
        {loading[activeTab]
          ? "Analyserer..."
          : `Kjør: ${TABS.find((t) => t.id === activeTab)?.label}`}
      </button>

      <div style={{ marginTop: 24 }}>{renderResult()}</div>
    </div>
  );
}
