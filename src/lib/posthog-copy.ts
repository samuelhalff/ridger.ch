// Localised provider notice, kept separate from browser-side capture.
const copy: Record<string, [string, string, string]> = {
  "fr": [
    "PostHog (hébergement UE) mesure les visites après votre accord.",
    "Avec votre accord, PostHog mesure la fréquentation des pages publiques et les interactions autorisées sur des serveurs européens. Un identifiant aléatoire de session est conservé dans le navigateur (30 minutes d’inactivité). Aucun contenu de formulaire, paramètre d’URL ou enregistrement de session n’est envoyé. Vous pouvez retirer votre accord dans les paramètres analytiques.",
    "Paramètres analytiques"
  ],
  "en": [
    "PostHog (EU hosting) measures visits after you consent.",
    "With your consent, PostHog measures visits to public pages and permitted interactions using European hosting. A random session identifier is stored in the browser (30 minutes of inactivity). No form content, URL parameters or session recordings are sent. You can withdraw consent in analytics settings.",
    "Analytics settings"
  ],
  "de": [
    "PostHog (EU-Hosting) misst Besuche nach Ihrer Einwilligung.",
    "Mit Ihrer Einwilligung misst PostHog Besuche öffentlicher Seiten und zulässige Interaktionen auf europäischen Servern. Eine zufällige Sitzungskennung wird im Browser gespeichert (30 Minuten Inaktivität). Formularinhalte, URL-Parameter und Sitzungsaufzeichnungen werden nicht übermittelt. Sie können Ihre Einwilligung in den Analyse-Einstellungen widerrufen.",
    "Analyse-Einstellungen"
  ],
  "es": [
    "PostHog (alojamiento en la UE) mide las visitas con su consentimiento.",
    "Con su consentimiento, PostHog mide las visitas a páginas públicas e interacciones autorizadas en servidores europeos. Se guarda un identificador de sesión aleatorio en el navegador (30 minutos de inactividad). No se envían contenidos de formularios, parámetros de URL ni grabaciones de sesión. Puede retirar su consentimiento en la configuración de análisis.",
    "Configuración de análisis"
  ],
  "pt": [
    "O PostHog (alojamento na UE) mede as visitas após o seu consentimento.",
    "Com o seu consentimento, o PostHog mede visitas a páginas públicas e interações autorizadas em servidores europeus. Um identificador de sessão aleatório é guardado no navegador (30 minutos de inatividade). Não são enviados conteúdos de formulários, parâmetros de URL nem gravações de sessões. Pode retirar o consentimento nas definições de análise.",
    "Definições de análise"
  ]
};
export function posthogCopy(locale: string) {
  const [banner, policy, settings] = copy[locale.split("-")[0]] ?? copy.en;
  return { banner, policy, settings };
}
