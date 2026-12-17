#!/usr/bin/env node
// Calcula, a partir de los datos que baja scripts/estado/relevar.sh, la antigüedad real de cada tarea
// y las alertas de ritmo de /actualizar-estado . No llama a GitHub: solo lee archivos.
//
// Uso: node scripts/estado/antiguedad.mjs --crudo crudo.json [--ramas ramas.tsv] [--deps deps.json]
//        [--hito hito.json] [--ahora 2026-12-16T18:00:00Z] [--project 3]
//   crudo.json  salida de la consulta GraphQL: { repository: { issues, pullRequests } }
//   ramas.tsv   una rama remota por línea: nombre<TAB>fecha-ISO-del-último-commit<TAB>autor
//   deps.json   { "<issue>": [números de issues que la bloquean y siguen abiertas] }
//   hito.json   { title, due_on } del hito en curso
// Reglas (todas en días CORRIDOS; los hábiles van al lado y son lunes a viernes, sin feriados):
//   - entrada a IN PROGRESS: último cambio de estado a IN PROGRESS del tablero; si no hay, la fecha de la
//     última asignación (se marca "asignación"); si tampoco, "no verificado". Nunca se usa updatedAt.
//   - último movimiento real: el último evento de la línea de tiempo (asignación, cambio de estado,
//     comentario) con su fecha y autor; el último commit de la rama se informa aparte.
//   - sin evidencia de trabajo: IN PROGRESS con responsable, sin rama ni commits y 2 días corridos o más.
import { readFileSync, existsSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, v) => (a.startsWith("--") ? [...acc, [a.slice(2), v[i + 1]]] : acc), []),
);
if (!args.crudo) {
  console.error("Uso: node antiguedad.mjs --crudo crudo.json [--ramas ramas.tsv] [--deps deps.json] [--hito hito.json] [--ahora ISO] [--project N]");
  process.exit(2);
}
const leer = (ruta, porDefecto) => (ruta && existsSync(ruta) ? JSON.parse(readFileSync(ruta, "utf8")) : porDefecto);
const crudo = leer(args.crudo, {});
const deps = leer(args.deps, {});
const hito = leer(args.hito, null);
const AHORA = new Date(args.ahora ?? Date.now());
const PROYECTO = args.project ? Number(args.project) : null;
const TZ = "America/Argentina/Buenos_Aires";

const ramas = existsSync(args.ramas ?? "")
  ? readFileSync(args.ramas, "utf8").split("\n").filter(Boolean).map((l) => {
      const [nombre, fecha, autor] = l.split("\t");
      return { nombre, fecha, autor };
    })
  : [];

const celda = (t) => String(t).replaceAll("|", "\\|");
const fmt = (d) => (d ? new Date(d).toLocaleString("es-AR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }) : "—");
const diaLocal = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ }); // AAAA-MM-DD
const horas = (desde) => Math.floor((AHORA - new Date(desde)) / 36e5);
const diasCorridos = (desde) => Math.floor((AHORA - new Date(desde)) / 864e5);
// Días lunes a viernes entre la fecha de inicio (excluida) y hoy (incluida).
function diasHabiles(desde) {
  let n = 0;
  const fin = diaLocal(AHORA);
  const d = new Date(`${diaLocal(desde)}T12:00:00Z`);
  for (;;) {
    d.setUTCDate(d.getUTCDate() + 1);
    const iso = d.toISOString().slice(0, 10);
    if (iso > fin) break;
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) n++;
  }
  return n;
}
const edad = (desde) => (desde ? `${diasCorridos(desde)} d (${diasHabiles(desde)} háb.)` : "no verificado");

function valorCampo(item, nombre) {
  const n = (item?.fieldValues?.nodes ?? []).find((v) => v?.field?.name?.toLowerCase() === nombre.toLowerCase());
  return n ? (n.name ?? n.date ?? null) : null;
}
function itemDelTablero(issue) {
  const items = issue.projectItems?.nodes ?? [];
  return (PROYECTO ? items.find((i) => i.project?.number === PROYECTO) : items[0]) ?? null;
}
const NOMBRE_EVENTO = {
  AssignedEvent: "asignación",
  ProjectV2ItemStatusChangedEvent: "cambio de columna",
  IssueComment: "comentario",
};
function eventos(issue) {
  return (issue.timelineItems?.nodes ?? [])
    .filter((e) => e?.createdAt)
    .map((e) => ({
      tipo: e.__typename,
      fecha: e.createdAt,
      autor: e.actor?.login ?? e.author?.login ?? "?",
      estado: e.status ?? null,
      asignado: e.assignee?.login ?? null,
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
function ramaDe(numero) {
  const er = new RegExp(`(^|/)${numero}-`);
  const rs = ramas.filter((r) => er.test(r.nombre)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return rs[0] ?? null;
}

const issues = (crudo.repository?.issues?.nodes ?? []).filter((i) => i.state === "OPEN");
const prs = crudo.repository?.pullRequests?.nodes ?? [];
const filas = [];
const alertas = [];

for (const i of issues) {
  const item = itemDelTablero(i);
  const estado = valorCampo(item, "Status") ?? "sin estado";
  const ev = eventos(i);
  const responsables = (i.assignees?.nodes ?? []).map((a) => a.login);
  const entradas = ev.filter((e) => e.tipo === "ProjectV2ItemStatusChangedEvent" && e.estado === "IN PROGRESS");
  const asignaciones = ev.filter((e) => e.tipo === "AssignedEvent");
  let desde = null;
  let origen = "";
  if (estado === "IN PROGRESS") {
    if (entradas.length) {
      desde = entradas.at(-1).fecha;
      origen = "tablero";
    } else if (asignaciones.length) {
      desde = asignaciones.at(-1).fecha;
      origen = "asignación";
    }
  }
  const ultimo = ev.at(-1);
  const rama = ramaDe(i.number);
  const bloqueos = deps[String(i.number)] ?? [];
  const delResponsable = ev.filter((e) => responsables.includes(e.autor) && e.tipo === "IssueComment").at(-1);
  const actividad = [rama?.fecha, delResponsable?.fecha].filter(Boolean).sort().at(-1) ?? null;

  filas.push({
    n: i.number,
    titulo: i.title,
    hito: i.milestone?.title ?? "sin hito",
    resp: responsables.join(", ") || "—",
    estado,
    desde: desde ? `${fmt(desde)}${origen === "asignación" ? " (asignación)" : ""}` : estado === "IN PROGRESS" ? "no verificado" : "—",
    edad: desde ? edad(desde) : "—",
    ultimo: ultimo ? `${fmt(ultimo.fecha)} @${ultimo.autor} (${NOMBRE_EVENTO[ultimo.tipo] ?? ultimo.tipo})` : "—",
    rama: rama ? `${rama.nombre} · ${fmt(rama.fecha)}` : "sin rama",
    bloqueada: bloqueos.length ? bloqueos.map((b) => `#${b}`).join(", ") : "—",
    prioridad: valorCampo(item, "Priority") ?? "no verificado",
  });

  if (estado === "IN PROGRESS" && responsables.length && desde) {
    const dias = diasCorridos(desde);
    if (!rama && dias >= 2) alertas.push(`#${i.number} IN PROGRESS hace ${dias} d con ${responsables.join(", ")} y SIN RAMA NI COMMITS: sin evidencia de trabajo.`);
    else if (dias >= 2 && actividad && diasCorridos(actividad) >= 2) alertas.push(`#${i.number} IN PROGRESS: ${diasCorridos(actividad)} d sin commits ni comentarios del responsable.`);
    if (dias >= 4) alertas.push(`#${i.number} lleva ${dias} d corridos en IN PROGRESS (umbral 4).`);
  }
  if (!responsables.length && hito && i.milestone?.title === hito.title) alertas.push(`#${i.number} del ${hito.title} no tiene responsable.`);
  if (bloqueos.length) alertas.push(`#${i.number} está bloqueada en la práctica por ${bloqueos.map((b) => `#${b}`).join(", ")} (abiertas).`);
}

const filasPr = [];
for (const p of prs) {
  if (p.isDraft) continue;
  const autor = p.author?.login;
  const revs = (p.reviews?.nodes ?? []).filter((r) => r.submittedAt).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const deOtros = revs.filter((r) => r.author?.login !== autor);
  const ultima = deOtros.at(-1) ?? null;
  const ultimoCommit = p.commits?.nodes?.at(-1)?.commit?.committedDate ?? null;
  const eventosPr = (p.timelineItems?.nodes ?? []).map((e) => e.createdAt).filter(Boolean).sort();
  const etiquetas = (p.labels?.nodes ?? []).map((l) => l.name);
  let situacion = "—";
  let esperando = null;
  if (ultima?.state === "CHANGES_REQUESTED" && !(ultimoCommit && ultimoCommit > ultima.submittedAt)) {
    situacion = `cambios solicitados por @${ultima.author?.login}, sin respuesta del autor`;
    esperando = ultima.submittedAt;
    if (horas(esperando) >= 24) alertas.push(`PR #${p.number}: cambios solicitados hace ${horas(esperando)} h sin respuesta del autor (@${autor}).`);
  } else if (etiquetas.includes("needs-qa")) {
    const base = [p.createdAt, ultimoCommit, eventosPr.at(-1)].filter(Boolean).sort().at(-1);
    if (!ultima || ultima.submittedAt < base) {
      situacion = "espera revisión de QA";
      esperando = base;
      if (horas(base) >= 24) alertas.push(`PR #${p.number} (needs-qa): ${horas(base)} h sin revisión de QA.`);
    } else situacion = `última revisión: ${ultima.state} de @${ultima.author?.login}`;
  } else if (ultima) situacion = `${ultima.state} de @${ultima.author?.login}`;
  filasPr.push({
    n: p.number,
    autor: autor ?? "?",
    apertura: fmt(p.createdAt),
    revision: ultima ? `${fmt(ultima.submittedAt)} · ${ultima.state}` : "sin revisión",
    situacion,
    horas: esperando ? `${horas(esperando)} h (${(horas(esperando) / 24).toFixed(1)} d)` : "—",
  });
}

console.log(`Instantánea: ${fmt(AHORA)} (${TZ}). Días corridos como cifra principal; hábiles = lunes a viernes, sin feriados.`);
if (hito) {
  const faltan = hito.due_on ? Math.ceil((new Date(hito.due_on) - AHORA) / 864e5) : null;
  const abiertas = filas.filter((f) => f.hito === hito.title).length;
  console.log(`Hito en curso: ${hito.title} · vence ${hito.due_on ? fmt(hito.due_on) : "sin fecha"}${faltan !== null ? ` · faltan ${faltan} d` : ""} · issues abiertas del hito: ${abiertas}`);
}
console.log("\n| Issue | Hito | Resp. | Columna | Entró a IN PROGRESS | Antigüedad | Último movimiento real | Rama · último commit | Bloqueada por | Priority |");
console.log("|---|---|---|---|---|---|---|---|---|---|");
for (const f of filas.sort((a, b) => a.n - b.n))
  console.log(`| #${f.n} ${celda(f.titulo.slice(0, 50))} | ${celda(f.hito)} | ${f.resp} | ${f.estado} | ${f.desde} | ${f.edad} | ${f.ultimo} | ${f.rama} | ${f.bloqueada} | ${f.prioridad} |`);
console.log("\n| PR | Autor | Apertura | Última revisión | Situación | Esperando |");
console.log("|---|---|---|---|---|---|");
for (const f of filasPr.sort((a, b) => a.n - b.n)) console.log(`| #${f.n} | @${f.autor} | ${f.apertura} | ${f.revision} | ${f.situacion} | ${f.horas} |`);
console.log("\nAlertas de ritmo:");
console.log(alertas.length ? alertas.map((a) => `- ${a}`).join("\n") : "- ninguna");
