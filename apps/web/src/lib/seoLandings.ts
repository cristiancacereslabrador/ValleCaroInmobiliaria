import { OperationType, PropertyType, type Property } from './api/types';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoLandingDefinition {
  slug: string;
  shortLabel: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  localGuideTitle: string;
  localGuideBody: string;
  zones: string[];
  operationType?: OperationType;
  propertyTypes?: PropertyType[];
}

export const HOME_FAQS: SeoFaqItem[] = [
  {
    question: '¿Cómo comprar una casa, quinta o apartamento en Venezuela de forma segura?',
    answer:
      'Acompañamos todo el proceso: verificamos solvencias municipales, cédula catastral, documento de propiedad en el Registro Inmobiliario y condiciones reales del inmueble (planta eléctrica, tanque de agua y estacionamiento) antes de firmar.',
  },
  {
    question: '¿Puedo comprar o vender una propiedad en Táchira si estoy fuera de Venezuela?',
    answer:
      'Sí. Muchos compradores y propietarios operan desde España, Estados Unidos o Colombia mediante poder especial debidamente apostillado o consularizado. Coordinamos visitas por videollamada, fotos y videos reales y seguimiento completo por WhatsApp.',
  },
  {
    question: '¿Cómo publico mi inmueble para venderlo o alquilarlo en el portal?',
    answer:
      'Solo debes llenar el formulario en la sección "Quiero vender" o escribirnos por WhatsApp. Realizamos una visita técnica, sugerimos un rango de precio real según el mercado de San Cristóbal y publicamos tu inmueble con fotos y videos optimizados.',
  },
  {
    question: '¿En qué zonas de San Cristóbal y Táchira trabajan principalmente?',
    answer:
      'Cubrimos San Cristóbal (Pirineos, La Castellana, La Concordia, Pueblo Nuevo, Santa Teresa, Barrio Obrero, La Ermita, La Machirí, Las Lomas) así como Táriba, Tucapé, Palmira y otros municipios del estado Táchira.',
  },
  {
    question: '¿Cuánto cuesta solicitar un avalúo u orientación de precio?',
    answer:
      'Puedes solicitar una visita orientativa sin compromiso en la sección "Solicitar avalúo". Evaluamos metros cuadrados, estado, servicios (planta eléctrica, agua) y comparables reales de la zona para ayudarte a fijar un precio competitivo en USD.',
  },
];

export const SEO_LANDINGS: SeoLandingDefinition[] = [
  {
    slug: 'apartamentos-en-venta-san-cristobal',
    shortLabel: 'Apartamentos en venta',
    metaTitle: 'Apartamentos en Venta en San Cristóbal, Táchira | Venezuela',
    metaDescription:
      'Encuentra apartamentos y penthouses en venta en San Cristóbal, Táchira. Fotos reales, precios en USD, planta eléctrica, tanque de agua y contacto directo por WhatsApp.',
    eyebrow: 'Venta · San Cristóbal, Táchira',
    h1: 'Apartamentos en venta en San Cristóbal, Táchira',
    intro:
      'Explora apartamentos, penthouses y estudios verificados en San Cristóbal y Táriba con fotos reales, metros cuadrados, puestos de estacionamiento y detalle de servicios básicos.',
    localGuideTitle: 'Qué revisar al comprar apartamento en San Cristóbal',
    localGuideBody:
      'En San Cristóbal y Tucapé, factores como planta eléctrica total o parcial, tanque de agua subterráneo, ascensor operativo, vigilancia 24 horas y ubicación cercana a la Av. Universidad, Pirineos o La Concordia definen la plusvalía real de un apartamento.',
    zones: ['La Concordia', 'Tucapé', 'Santa Teresa', 'La Castellana', 'La Ermita', 'La Machirí'],
    operationType: OperationType.SALE,
    propertyTypes: [PropertyType.APARTMENT, PropertyType.PENTHOUSE, PropertyType.STUDIO],
  },
  {
    slug: 'quintas-en-venta-san-cristobal',
    shortLabel: 'Quintas en venta',
    metaTitle: 'Quintas en Venta en San Cristóbal, Táchira | Bienes Raíces Venezuela',
    metaDescription:
      'Quintas y casas familiares en venta en San Cristóbal, Táchira. Conjuntos cerrados, jardines, planta eléctrica y acompañamiento inmobiliario seguro en Venezuela.',
    eyebrow: 'Venta · Quintas en Táchira',
    h1: 'Quintas en venta en San Cristóbal, Táchira',
    intro:
      'Selección de quintas y residencias unifamiliares en las mejores urbanizaciones de San Cristóbal, con amplio terreno, privacidad y acompañamiento completo hasta el registro.',
    localGuideTitle: 'Zonas más buscadas para comprar quinta en Táchira',
    localGuideBody:
      'Urbanizaciones consolidadas como Pirineos, Pueblo Nuevo, La Castellana y Táchira Country Club concentran la mayor demanda de quintas por su clima fresco, seguridad y fácil acceso a colegios, centros comerciales y vías principales.',
    zones: ['Pirineos', 'Pueblo Nuevo', 'La Castellana', 'Táchira Country Club', 'Las Lomas'],
    operationType: OperationType.SALE,
    propertyTypes: [PropertyType.QUINTA, PropertyType.HOUSE],
  },
  {
    slug: 'townhouses-en-venta-san-cristobal',
    shortLabel: 'Townhouses en venta',
    metaTitle: 'Townhouses en Venta en San Cristóbal, Táchira | Venezuela',
    metaDescription:
      'Townhouses modernos en venta en conjuntos cerrados de San Cristóbal, Táchira. Financiamiento directo en opciones seleccionadas y visitas coordinadas por WhatsApp.',
    eyebrow: 'Venta · Conjuntos cerrados',
    h1: 'Townhouses en venta en San Cristóbal, Táchira',
    intro:
      'Descubre townhouses modernos en conjuntos privados de La Castellana, Pirineos y zonas residenciales de alta revalorización en San Cristóbal.',
    localGuideTitle: 'Ventajas de invertir en un townhouse en Táchira',
    localGuideBody:
      'Los townhouses en conjunto cerrado combinan la amplitud de una casa con la seguridad de vigilancia privada, áreas sociales y bajo mantenimiento exterior, siendo una de las opciones con mayor liquidez en el mercado inmobiliario de San Cristóbal.',
    zones: ['La Castellana', 'Pirineos 2', 'Táchira Country Club', 'Terraza del Sol'],
    operationType: OperationType.SALE,
    propertyTypes: [PropertyType.TOWNHOUSE],
  },
  {
    slug: 'casas-en-venta-tachira',
    shortLabel: 'Casas en venta',
    metaTitle: 'Casas en Venta en San Cristóbal y Táchira | Comprar en Venezuela',
    metaDescription:
      'Catálogo actualizado de casas, quintas y townhouses en venta en Táchira, Venezuela. Precios en USD, fotos y videos reales y asesoría inmobiliaria directa.',
    eyebrow: 'Venta · Estado Táchira',
    h1: 'Casas en venta en San Cristóbal y Táchira',
    intro:
      'Revisa nuestra oferta de casas, quintas y townhouses disponibles en el estado Táchira, con información transparente sobre terreno, construcción, documentación y financiamiento.',
    localGuideTitle: 'Asesoría integral para comprar casa en Táchira',
    localGuideBody:
      'Te orientamos desde la selección de la zona y la negociación en USD hasta la revisión de documentos y firma en registro, tanto si estás en San Cristóbal como si compras desde el extranjero.',
    zones: ['San Cristóbal', 'Táriba', 'Palmira', 'Pueblo Nuevo', 'Pirineos', 'La Castellana'],
    operationType: OperationType.SALE,
    propertyTypes: [PropertyType.HOUSE, PropertyType.QUINTA, PropertyType.TOWNHOUSE],
  },
  {
    slug: 'alquiler-en-san-cristobal',
    shortLabel: 'Inmuebles en alquiler',
    metaTitle: 'Alquiler de Apartamentos, Casas y Locales en San Cristóbal, Táchira',
    metaDescription:
      'Propiedades en alquiler en San Cristóbal, Táchira: apartamentos amoblados o vacíos, casas y locales comerciales con trato transparente y respuesta el mismo día.',
    eyebrow: 'Alquiler · San Cristóbal, Táchira',
    h1: 'Inmuebles en alquiler en San Cristóbal, Táchira',
    intro:
      'Consulta apartamentos, casas y locales disponibles en alquiler en San Cristóbal y municipios vecinos con condiciones claras y visitas coordinadas por WhatsApp.',
    localGuideTitle: 'Requisitos habituales para alquilar en San Cristóbal',
    localGuideBody:
      'Gestionamos contratos claros para inquilinos y propietarios, verificando el inventario de entrega, estado de servicios y condiciones de negociación sin rodeos.',
    zones: ['Barrio Obrero', 'La Concordia', 'Pirineos', 'Centro', 'La Castellana', 'Pueblo Nuevo'],
    operationType: OperationType.RENT,
  },
  {
    slug: 'locales-y-oficinas-san-cristobal',
    shortLabel: 'Locales y oficinas',
    metaTitle: 'Locales Comerciales, Oficinas y Galpones en San Cristóbal, Táchira',
    metaDescription:
      'Locales comerciales, oficinas y galpones en venta y alquiler en San Cristóbal, Táchira. Ubicaciones estratégicas para comercio e inversión en Venezuela.',
    eyebrow: 'Comercial · Táchira',
    h1: 'Locales comerciales, oficinas y galpones en San Cristóbal',
    intro:
      'Espacios comerciales, oficinas y galpones en zonas de alto tráfico peatonal y vehicular de San Cristóbal y la zona industrial.',
    localGuideTitle: 'Cómo elegir ubicación comercial en San Cristóbal',
    localGuideBody:
      'Evaluamos tráfico peatonal, estacionamiento para clientes, acceso de carga y respaldo eléctrico para ayudarte a ubicar tu negocio o inversión comercial en el punto adecuado.',
    zones: ['Barrio Obrero', 'Centro', 'La Concordia', 'Zona Industrial', 'Av. Carabobo'],
    propertyTypes: [PropertyType.COMMERCIAL, PropertyType.OFFICE, PropertyType.WAREHOUSE],
  },
  {
    slug: 'terrenos-y-fincas-tachira',
    shortLabel: 'Terrenos y fincas',
    metaTitle: 'Terrenos y Fincas en Venta en Táchira, Venezuela',
    metaDescription:
      'Terrenos residenciales, lotes comerciales y fincas en venta en el estado Táchira, Venezuela. Asesoría en documentación y visitas técnicas.',
    eyebrow: 'Inversión · Terrenos y Fincas',
    h1: 'Terrenos y fincas en venta en Táchira, Venezuela',
    intro:
      'Oportunidades en terrenos para desarrollo residencial o comercial y fincas productivas en los Andes venezolanos.',
    localGuideTitle: 'Verificación técnica antes de comprar terreno o finca',
    localGuideBody:
      'Revisamos linderos, acceso a servicios públicos, zonificación y cadena titulativa para proteger tu inversión en tierras dentro del estado Táchira.',
    zones: ['San Cristóbal', 'Cárdenas', 'Guásimos', 'Capacho', 'Andrés Bello'],
    propertyTypes: [PropertyType.LAND, PropertyType.FARM],
  },
  {
    slug: 'propiedades-en-venta-venezuela',
    shortLabel: 'Propiedades en Venezuela',
    metaTitle: 'Comprar y Vender Propiedades en Venezuela | Bienes Raíces Táchira',
    metaDescription:
      'Portal inmobiliario para comprar y vender propiedades en Venezuela con foco en San Cristóbal y Táchira. Precios reales en USD, tours 360°, mapas y asesoría directa.',
    eyebrow: 'Bienes Raíces · Venezuela',
    h1: 'Propiedades en venta en Venezuela — San Cristóbal y Táchira',
    intro:
      'Catálogo curado de propiedades en venta en Venezuela, enfocado en San Cristóbal y el estado Táchira, con fotos reales, videos, ubicación en mapa y asesoría para compradores locales y venezolanos en el exterior.',
    localGuideTitle: 'Por qué invertir en bienes raíces en Táchira, Venezuela',
    localGuideBody:
      'El mercado inmobiliario tachirense ofrece alta actividad comercial binacional, excelente relación precio por metro cuadrado en USD y demanda constante de vivienda familiar y espacios comerciales.',
    zones: ['San Cristóbal', 'Táriba', 'Tucapé', 'Pirineos', 'La Castellana', 'La Concordia'],
    operationType: OperationType.SALE,
  },
];

export function getSeoLandingBySlug(slug: string): SeoLandingDefinition | undefined {
  return SEO_LANDINGS.find((item) => item.slug === slug);
}

export function filterPropertiesForLanding(
  properties: Property[],
  landing: SeoLandingDefinition,
): Property[] {
  return properties.filter((property) => {
    if (landing.operationType && property.operationType !== landing.operationType) {
      return false;
    }
    if (landing.propertyTypes && landing.propertyTypes.length > 0) {
      return landing.propertyTypes.includes(property.type);
    }
    return true;
  });
}
