/* =========================================================
   ANESTESIA SEGURA — CATÁLOGOS Y DATOS MAESTROS
   =========================================================

   Este archivo contiene únicamente listas de opciones.
   Es el archivo más seguro de editar: si necesita agregar
   una complicación, una especialidad o un motivo de
   suspensión, agréguela a la lista correspondiente
   respetando las comas y las comillas.

   NO contiene lógica ni datos de pacientes.
   ========================================================= */

/* ---------------------------------------------------------
   ROLES
   --------------------------------------------------------- */

const ROLES = {
  ADMIN: "ADMIN",
  JEFATURA_CLINICA: "JEFATURA_CLINICA",
  JEFATURA_ADMINISTRATIVA: "JEFATURA_ADMINISTRATIVA",
  ANESTESIOLOGO: "ANESTESIOLOGO",
  RESIDENTE: "RESIDENTE",
  RECUPERACION: "RECUPERACION",
};

const ROLE_NAMES = {
  ADMIN: "Administrador",
  JEFATURA_CLINICA: "Jefatura clínica",
  JEFATURA_ADMINISTRATIVA: "Jefatura administrativa",
  ANESTESIOLOGO: "Anestesiólogo",
  RESIDENTE: "Residente",
  RECUPERACION: "Médico de recuperación",
};

/* Los tres roles superiores tienen EXACTAMENTE los mismos permisos. */

const MANAGEMENT_ROLES = [
  ROLES.ADMIN,
  ROLES.JEFATURA_CLINICA,
  ROLES.JEFATURA_ADMINISTRATIVA,
];

function isManagement(role) {
  return MANAGEMENT_ROLES.includes(role);
}

/* ---------------------------------------------------------
   CATEGORÍAS DE COMPLICACIONES
   --------------------------------------------------------- */

const COMPLICATION_CATEGORIES = [
  {
    id: "RESP",
    name: "Respiratoria / vía aérea",
    icon: "🫁",
    items: [
      "Ventilación difícil",
      "Intubación difícil",
      "Intubación fallida",
      "Vía aérea imposible",
      "Laringoespasmo",
      "Broncoespasmo",
      "Obstrucción de vía aérea",
      "Apnea",
      "Hipoventilación",
      "Hipoxemia",
      "Intubación esofágica",
      "Intubación endobronquial",
      "Extubación accidental",
      "Reintubación",
      "Aspiración pulmonar",
      "Neumotórax",
      "Edema pulmonar",
      "Lesión de vía aérea",
      "Otro",
    ],
  },
  {
    id: "CARDIO",
    name: "Cardiovascular / hemodinámica",
    icon: "❤️",
    items: [
      "Hipotensión",
      "Hipertensión severa",
      "Bradicardia",
      "Taquicardia",
      "Arritmia",
      "Inestabilidad hemodinámica",
      "Isquemia miocárdica",
      "Shock",
      "Paro cardíaco",
      "Necesidad inesperada de vasoactivos",
      "Cardioversión / desfibrilación",
      "Otro",
    ],
  },
  {
    id: "NEURO",
    name: "Neurológica",
    icon: "🧠",
    items: [
      "Convulsión",
      "Alteración del estado de conciencia",
      "Despertar prolongado",
      "Déficit neurológico",
      "Lesión nerviosa periférica",
      "Lesión medular",
      "Evento cerebrovascular",
      "Awareness / recuerdo intraoperatorio",
      "Delirium / agitación severa",
      "Otro",
    ],
  },
  {
    id: "MED",
    name: "Medicamentos",
    icon: "💉",
    items: [
      "Medicamento incorrecto",
      "Dosis incorrecta",
      "Vía incorrecta",
      "Paciente incorrecto",
      "Error de dilución",
      "Error de concentración",
      "Error de bomba",
      "Infusión incorrecta",
      "Omisión de medicamento",
      "Administración duplicada",
      "Medicamento vencido",
      "Reacción adversa",
      "Interacción farmacológica",
      "Otro",
    ],
  },
  {
    id: "ANAF",
    name: "Anafilaxia / alergia",
    icon: "⚡",
    items: [
      "Anafilaxia",
      "Reacción alérgica",
      "Reacción transfusional",
      "Sospecha de alergia medicamentosa",
      "Otro",
    ],
  },
  {
    id: "HEMO",
    name: "Hemorragia / coagulación / transfusión",
    icon: "🩸",
    items: [
      "Hemorragia mayor",
      "Hemorragia inesperada",
      "Transfusión masiva",
      "Coagulopatía",
      "Error transfusional",
      "Reacción transfusional",
      "Transfusión no prevista",
      "Otro",
    ],
  },
  {
    id: "MET",
    name: "Metabólica / temperatura",
    icon: "🌡️",
    items: [
      "Hipotermia",
      "Hipertermia",
      "Hipertermia maligna",
      "Hipoglicemia",
      "Hiperglicemia severa",
      "Alteración del sodio",
      "Alteración del potasio",
      "Acidosis severa",
      "Otro trastorno metabólico",
      "Otro",
    ],
  },
  {
    id: "REGIONAL",
    name: "Anestesia regional",
    icon: "🧴",
    items: [
      "Bloqueo fallido",
      "Bloqueo incorrecto",
      "Lado incorrecto",
      "Toxicidad sistémica por anestésico local",
      "Punción vascular",
      "Hematoma",
      "Infección",
      "Lesión neurológica",
      "Neumotórax",
      "Bloqueo alto / total",
      "Complicación de catéter",
      "Otro",
    ],
  },
  {
    id: "TRAUMA",
    name: "Trauma relacionado con anestesia",
    icon: "🩹",
    items: [
      "Lesión dental",
      "Lesión labial",
      "Lesión lingual",
      "Lesión ocular",
      "Abrasión corneal",
      "Lesión cutánea",
      "Lesión por posicionamiento",
      "Lesión nerviosa",
      "Quemadura",
      "Caída",
      "Otro",
    ],
  },
  {
    id: "ACCESO",
    name: "Acceso vascular / dispositivos",
    icon: "🧪",
    items: [
      "Acceso arterial complicado",
      "Acceso venoso central complicado",
      "Hematoma",
      "Hemorragia",
      "Punción arterial inadvertida",
      "Neumotórax",
      "Hemotórax",
      "Embolia aérea",
      "Catéter mal posicionado",
      "Extravasación",
      "Otro",
    ],
  },
  {
    id: "EQUIPO",
    name: "Equipos / tecnología",
    icon: "🖥️",
    items: [
      "Falla de ventilador",
      "Falla de máquina de anestesia",
      "Falla de monitorización",
      "Falla de bomba de infusión",
      "Falla de suministro de gases",
      "Falla de equipo de vía aérea",
      "Problema eléctrico",
      "Problema de software",
      "Otro",
    ],
  },
  {
    id: "RECUP",
    name: "Recuperación posanestésica",
    icon: "🛏️",
    items: [
      "Hipoxemia",
      "Apnea",
      "Obstrucción",
      "Laringoespasmo",
      "Broncoespasmo",
      "Reintubación",
      "Dolor severo",
      "Náuseas / vómitos severos",
      "Sedación excesiva",
      "Agitación / delirium",
      "Hipotensión",
      "Arritmia",
      "Paro cardíaco",
      "Ingreso inesperado a UCI",
      "Otro",
    ],
  },
  {
    id: "PROCESO",
    name: "Procesos / sistema",
    icon: "⚠️",
    items: [
      "Paciente equivocado",
      "Procedimiento equivocado",
      "Sitio equivocado",
      "Ayuno inadecuado",
      "Evaluación preoperatoria incompleta",
      "Falta de equipo",
      "Falta de medicamento",
      "Falta de sangre / hemoderivados",
      "Retraso de atención",
      "Problema de comunicación",
      "Handover deficiente",
      "Falta de personal",
      "Error de identificación",
      "Incumplimiento de protocolo",
      "Otro",
    ],
  },
  {
    id: "OUTCOME",
    name: "Outcome mayor",
    icon: "☠️",
    items: [
      "Paro cardíaco",
      "Ingreso inesperado a UCI",
      "Ventilación mecánica no prevista",
      "Reintubación",
      "Procedimiento adicional",
      "Daño permanente",
      "Muerte",
      "Otro",
    ],
  },
  {
    id: "OTRO",
    name: "Otro",
    icon: "➕",
    items: ["Otro"],
  },
];

/* ---------------------------------------------------------
   ESPECIALIDADES
   --------------------------------------------------------- */

const SPECIALTIES = [
  "Cirugía general",
  "Ortopedia",
  "Neurocirugía",
  "Cardiovascular",
  "Urología",
  "ORL",
  "Oftalmología",
  "Cirugía plástica",
  "Odontología",
  "Gastroenterología / endoscopía",
  "Radiología / intervencionismo",
  "Obstetricia / ginecología",
  "Pediatría",
  "Otra",
];

/* ---------------------------------------------------------
   CLASIFICACIÓN DE GRAVEDAD
   --------------------------------------------------------- */

const SEVERITY_LABELS = {
  0: "Near miss / sin daño",
  1: "Leve",
  2: "Moderada",
  3: "Grave",
  4: "Daño permanente",
  5: "Muerte",
};

/* ---------------------------------------------------------
   TIPOS DE EVENTO
   --------------------------------------------------------- */

const EVENT_TYPES = [
  "COMPLICACION",
  "EVENTO_ADVERSO",
  "NEAR_MISS",
  "INCIDENTE_SEGURIDAD",
];

const EVENT_TYPE_LABELS = {
  COMPLICACION: "Complicación",
  EVENTO_ADVERSO: "Evento adverso",
  NEAR_MISS: "Near miss / casi evento",
  INCIDENTE_SEGURIDAD: "Incidente de seguridad",
};

/* ---------------------------------------------------------
   FASES DEL PROCESO ANESTÉSICO
   --------------------------------------------------------- */

const ANESTHESIA_PHASES = [
  "Preoperatorio",
  "Inducción",
  "Manejo de vía aérea",
  "Mantenimiento",
  "Emergencia anestésica",
  "Extubación",
  "Traslado",
  "Recuperación",
  "Primeras 24 horas",
  "Posterior a 24 horas",
];

/* ---------------------------------------------------------
   TÉCNICAS ANESTÉSICAS
   --------------------------------------------------------- */

const ANESTHESIA_TECHNIQUES = [
  "Anestesia general",
  "Sedación",
  "Anestesia regional",
  "General + regional",
  "Neuroaxial",
  "MAC",
  "Otra",
];

/* ---------------------------------------------------------
   PRIORIDAD QUIRÚRGICA
   --------------------------------------------------------- */

const SURGERY_URGENCY = ["ELECTIVA", "URGENTE", "EMERGENTE"];

/* ---------------------------------------------------------
   SEXO
   --------------------------------------------------------- */

const SEX_OPTIONS = ["F", "M", "INTERSEX", "NO_ESPECIFICADO"];

const SEX_LABELS = {
  F: "Femenino",
  M: "Masculino",
  INTERSEX: "Intersex",
  NO_ESPECIFICADO: "No especificado",
};

/* ---------------------------------------------------------
   ASA
   --------------------------------------------------------- */

const ASA_OPTIONS = ["I", "II", "III", "IV", "V", "VI"];

/* ---------------------------------------------------------
   UBICACIONES
   --------------------------------------------------------- */

const LOCATIONS = [
  "Sala de operaciones",
  "Recuperación",
  "UCI",
  "Urgencias",
  "Hemodinamia",
  "Radiología",
  "Endoscopía",
  "Otro",
];

/* ---------------------------------------------------------
   COMORBILIDADES
   --------------------------------------------------------- */

/*
  «Alergias» abre un campo de texto para anotar cuáles.
  El nombre debe coincidir exactamente con COMORBILIDAD_ALERGIAS.
*/
const COMORBIDITIES = [
  "Cardiovascular",
  "Respiratoria",
  "Neurológica",
  "Renal",
  "Hepática",
  "Hematológica",
  "Metabólica / endocrina",
  "Genética",
  "Vía aérea difícil conocida",
  "Prematuridad",
  "Alergias",
  "Otra",
];

const COMORBILIDAD_ALERGIAS = "Alergias";

/* ---------------------------------------------------------
   INTERVENCIONES
   --------------------------------------------------------- */

const INTERVENTIONS = [
  "Ninguna",
  "Oxígeno",
  "Maniobras de vía aérea",
  "Ventilación con presión positiva",
  "Intubación",
  "Reintubación",
  "Fármacos",
  "Vasopresores",
  "Fluidos",
  "Transfusión",
  "RCP",
  "Cardioversión / desfibrilación",
  "Procedimiento invasivo",
  "Cirugía",
  "Ingreso UCI",
  "ECMO",
  "Otro",
];

/* ---------------------------------------------------------
   OUTCOMES
   --------------------------------------------------------- */

const OUTCOMES = [
  "Resolución completa",
  "Recuperación prolongada",
  "Hospitalización prolongada",
  "UCI no planificada",
  "Daño temporal",
  "Daño permanente",
  "Muerte",
];

/* ---------------------------------------------------------
   PREVENTABILIDAD
   --------------------------------------------------------- */

const PREVENTABILITY = [
  "Sí",
  "Probablemente sí",
  "Probablemente no",
  "No",
  "No se puede determinar",
];

/* ---------------------------------------------------------
   MOTIVOS DE SUSPENSIÓN QUIRÚRGICA
   --------------------------------------------------------- */

const CANCELLATION_REASONS = [
  "Condición clínica del paciente",
  "Paciente no se presentó",
  "Ayuno inadecuado",
  "Falta de preparación",
  "Falta de cama",
  "Falta de sangre / hemoderivados",
  "Falta de equipo",
  "Falta de personal",
  "Problema anestésico",
  "Problema quirúrgico",
  "Problema administrativo",
  "Problema de infraestructura",
  "Tiempo quirúrgico insuficiente",
  "Emergencia que desplazó cirugía",
  "Otro",
];

/* ---------------------------------------------------------
   TIPOS DE PERIODO
   --------------------------------------------------------- */

const PERIOD_TYPES = ["MES", "TRIMESTRE", "SEMESTRE", "AÑO"];
