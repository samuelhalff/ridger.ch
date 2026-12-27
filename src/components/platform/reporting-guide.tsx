import Link from "next/link";
import { buildInternalUrl } from "@/src/lib/paths";
import type { Locale } from "@/src/lib/i18n";

const copy: Record<Locale, { title: string; lead: string; items: [string, string, string][]; register: string }> = {
  fr: {
    title: "Comment lire votre reporting consolidé",
    lead: "Les positions, les montants, les frais et les économies présentés ci-dessus sont fictifs : ils illustrent la lecture d’un rapport, pas un portefeuille réel ni une promesse de résultat.",
    items: [
      ["Comparer les relevés", "Retrouvez les avoirs par dépositaire et les biens immobiliers dans une vue d’ensemble. Fixons ensemble la fréquence des rapports et les écarts à examiner.", "Reporting consolidé"],
      ["Maîtriser les accès", "Les documents et données sont hébergés en Suisse et partagés avec les personnes que vous désignez. Précisons les accès nécessaires à chaque conseiller.", "Coffre-fort numérique"],
      ["Conserver les décisions", "Les rapports permettent de préparer les échanges avec vos banques et conseillers. Ceux-ci restent responsables de la gestion et de l’exécution des placements.", "Coordination family office"],
    ],
    register: "Vérifier l’opérateur au registre du commerce (Genève)",
  },
  en: {
    title: "How to read your consolidated report",
    lead: "The holdings, amounts, fees and savings shown above are fictional: they illustrate a report, not a real portfolio or a promise of results.",
    items: [
      ["Compare statements", "See holdings by custodian and real estate in one overview. Together, agree the reporting frequency and discrepancies to investigate.", "Consolidated reporting"],
      ["Control access", "Documents and data are hosted in Switzerland and shared with people you designate. Agree the access each adviser needs.", "Digital vault"],
      ["Record decisions", "Reports help prepare discussions with your banks and advisers. They remain responsible for investment management and execution.", "Family office coordination"],
    ],
    register: "Verify the operator in Geneva’s commercial register (FR)",
  },
  de: {
    title: "So lesen Sie Ihr konsolidiertes Reporting",
    lead: "Die oben dargestellten Positionen, Beträge, Gebühren und Einsparungen sind fiktiv: Sie veranschaulichen einen Bericht, kein reales Portfolio und kein Ergebnisversprechen.",
    items: [
      ["Auszüge vergleichen", "Sehen Sie Vermögenswerte nach Depotbank und Immobilien in einer Übersicht. Legen wir gemeinsam den Berichtsrhythmus und zu prüfende Abweichungen fest.", "Konsolidiertes Reporting"],
      ["Zugriffe kontrollieren", "Dokumente und Daten werden in der Schweiz gehostet und nur mit von Ihnen bestimmten Personen geteilt. Klären wir, welche Zugriffe jeder Berater benötigt.", "Digitaler Tresor"],
      ["Entscheidungen dokumentieren", "Die Berichte bereiten Gespräche mit Banken und Beratern vor. Diese bleiben für Anlageverwaltung und Ausführung verantwortlich.", "Family-Office-Koordination"],
    ],
    register: "Betreiber im Genfer Handelsregister prüfen (FR)",
  },
  es: {
    title: "Cómo leer su informe consolidado",
    lead: "Las posiciones, importes, comisiones y ahorros de arriba son ficticios: ilustran un informe, no una cartera real ni una promesa de resultados.",
    items: [
      ["Comparar extractos", "Consulte los activos por depositario y los inmuebles en una visión conjunta. Acordemos la frecuencia de los informes y las discrepancias que conviene examinar.", "Información consolidada"],
      ["Controlar los accesos", "Los documentos y datos se alojan en Suiza y se comparten con las personas que usted designe. Acordemos los accesos necesarios para cada asesor.", "Caja fuerte digital"],
      ["Documentar las decisiones", "Los informes ayudan a preparar conversaciones con bancos y asesores. Estos siguen siendo responsables de la gestión y ejecución de las inversiones.", "Coordinación family office"],
    ],
    register: "Verificar al operador en el registro mercantil de Ginebra (FR)",
  },
  pt: {
    title: "Como ler o seu relatório consolidado",
    lead: "As posições, os montantes, as comissões e as poupanças acima são fictícios: ilustram um relatório, não uma carteira real nem uma promessa de resultados.",
    items: [
      ["Comparar extratos", "Consulte os ativos por depositário e os imóveis numa visão de conjunto. Definamos a frequência dos relatórios e as divergências a analisar.", "Reporting consolidado"],
      ["Controlar os acessos", "Os documentos e dados são alojados na Suíça e partilhados com as pessoas que designar. Definamos os acessos necessários para cada consultor.", "Cofre digital"],
      ["Documentar as decisões", "Os relatórios ajudam a preparar conversas com bancos e consultores. Estes mantêm a responsabilidade pela gestão e execução dos investimentos.", "Coordenação family office"],
    ],
    register: "Verificar o operador no registo comercial de Genebra (FR)",
  },
};
const paths = ["/services/consolidated-reporting", "/services/digital-vault", "/services/family-office-coordination"] as const;

export function ReportingGuide({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <section aria-labelledby="reporting-guide-title" className="mx-auto mt-10 max-w-[1080px] border-y border-border py-8">
      <h2 id="reporting-guide-title" className="font-display text-2xl leading-tight text-foreground sm:text-3xl">{t.title}</h2>
      <p className="mt-4 max-w-[70ch] text-base leading-7 text-muted-foreground">{t.lead}</p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-3">
        {t.items.map(([title, body, link], index) => (
          <li key={paths[index]} className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground">{title}</h3>
            <p className="text-base leading-7 text-muted-foreground">{body}</p>
            <Link href={buildInternalUrl(paths[index], locale)} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">{link}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OperatorRegisterLink({ locale }: { locale: Locale }) {
  return (
    <a href="https://www.ge.ch/recherche-entreprises-dans-registre-du-commerce-geneve" className="flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
      {copy[locale].register}
    </a>
  );
}
