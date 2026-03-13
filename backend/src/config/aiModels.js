/**
 * AI Models Configuration
 * 
 * Configuration for Transformers.js models used in classification and clustering
 */

export const AI_MODELS = {
    // Multilingual embedding model for better semantic understanding
    embedding: {
        name: 'Xenova/multilingual-e5-small',
        task: 'feature-extraction',
        size: '120MB',
        languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko', 'hi'],
        description: 'Multilingual embeddings for semantic similarity across languages'
    },

    // Zero-shot classification model for category assignment
    classification: {
        name: 'Xenova/mobilebert-uncased-mnli',
        task: 'zero-shot-classification',
        size: '100MB',
        threshold: 0.6,
        description: 'Zero-shot classification for assigning documents to categories'
    }
};

// Classification settings
export const CLASSIFICATION_CONFIG = {
    // Enable/disable AI classification (fallback to keyword-based if false)
    enabled: process.env.USE_AI_CLASSIFICATION !== 'false',

    // Minimum confidence threshold for category assignment
    confidenceThreshold: parseFloat(process.env.CLASSIFICATION_THRESHOLD) || 0.6,

    // Maximum text length to process (characters)
    maxTextLength: 1000,

    // Number of keywords to extract per document
    keywordCount: 10,

    // Number of candidate categories to generate
    candidateCount: 5,

    // Model cache directory (defaults to ~/.cache/huggingface/)
    cacheDir: process.env.TRANSFORMERS_CACHE || null
};

// Domain categories for keyword mapping
export const DOMAIN_CATEGORIES = {
    technology: ['software', 'computer', 'programming', 'code', 'data', 'system', 'cloud', 'blockchain', 'artificial', 'intelligence', 'machine', 'learning', 'algorithm', 'database', 'network', 'security', 'web', 'app', 'api', 'development'],
    travel: ['travel', 'destination', 'visit', 'tour', 'trip', 'journey', 'explore', 'country', 'city', 'hotel', 'flight', 'vacation', 'tourism', 'adventure', 'backpack', 'cruise', 'resort'],
    recipes: ['recipe', 'ingredient', 'cook', 'bake', 'food', 'dish', 'meal', 'cuisine', 'pizza', 'pasta', 'chicken', 'vegetable', 'dessert', 'breakfast', 'dinner', 'lunch', 'kitchen', 'chef', 'receta', 'cocina', 'comida'],
    fitness: ['fitness', 'exercise', 'workout', 'training', 'muscle', 'strength', 'cardio', 'yoga', 'gym', 'health', 'weight', 'diet', 'nutrition', 'running', 'cycling', 'swimming'],
    business: ['business', 'market', 'company', 'finance', 'investment', 'strategy', 'management', 'sales', 'revenue', 'profit', 'customer', 'product', 'service', 'entrepreneur', 'startup', 'corporate'],
    education: ['education', 'learning', 'study', 'course', 'student', 'teacher', 'school', 'university', 'college', 'lesson', 'class', 'exam', 'degree', 'academic', 'research', 'thesis'],
    science: ['science', 'research', 'experiment', 'theory', 'hypothesis', 'biology', 'chemistry', 'physics', 'astronomy', 'geology', 'laboratory', 'scientific', 'discovery', 'analysis'],
    medical: ['medical', 'health', 'doctor', 'patient', 'hospital', 'medicine', 'treatment', 'disease', 'diagnosis', 'therapy', 'clinical', 'healthcare', 'pharmaceutical', 'surgery'],
    legal: ['legal', 'law', 'court', 'attorney', 'lawyer', 'contract', 'agreement', 'regulation', 'compliance', 'litigation', 'justice', 'rights', 'legislation', 'judicial'],
    arts: ['art', 'artist', 'painting', 'sculpture', 'music', 'dance', 'theater', 'performance', 'creative', 'design', 'gallery', 'exhibition', 'culture', 'aesthetic'],
    literature: ['book', 'novel', 'story', 'author', 'writer', 'literature', 'poetry', 'fiction', 'reading', 'chapter', 'character', 'plot', 'narrative', 'publication'],
    sports: ['sport', 'game', 'team', 'player', 'match', 'competition', 'championship', 'football', 'basketball', 'baseball', 'soccer', 'tennis', 'golf', 'athlete', 'coach'],
    entertainment: ['entertainment', 'movie', 'film', 'television', 'show', 'actor', 'actress', 'director', 'cinema', 'video', 'streaming', 'series', 'episode', 'celebrity'],
    news: ['news', 'article', 'report', 'journalist', 'media', 'press', 'headline', 'breaking', 'update', 'coverage', 'story', 'current', 'events', 'politics'],
    finance: ['finance', 'money', 'bank', 'credit', 'loan', 'mortgage', 'insurance', 'tax', 'accounting', 'budget', 'savings', 'investment', 'stock', 'trading'],
    real_estate: ['real', 'estate', 'property', 'house', 'home', 'apartment', 'rent', 'lease', 'mortgage', 'buyer', 'seller', 'agent', 'listing', 'residential'],
    automotive: ['car', 'vehicle', 'automobile', 'truck', 'motorcycle', 'engine', 'driving', 'automotive', 'mechanic', 'repair', 'maintenance', 'dealer', 'model'],
    fashion: ['fashion', 'clothing', 'style', 'design', 'apparel', 'outfit', 'trend', 'wardrobe', 'dress', 'shirt', 'pants', 'shoes', 'accessories', 'brand'],
    environment: ['environment', 'climate', 'nature', 'ecology', 'conservation', 'sustainability', 'green', 'renewable', 'pollution', 'wildlife', 'ecosystem', 'carbon'],
    personal: ['personal', 'diary', 'journal', 'note', 'memo', 'reminder', 'thought', 'reflection', 'private', 'life', 'experience', 'memory']
};

// Stopwords for multiple languages
export const STOPWORDS = {
    en: new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'this', 'that', 'with', 'from', 'have', 'they', 'will', 'your', 'what', 'been', 'more', 'when', 'some', 'than', 'them', 'very', 'were', 'about', 'after', 'before', 'could', 'would', 'should', 'there', 'their', 'these', 'those', 'which', 'while', 'where']),

    es: new Set(['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'ser', 'se', 'no', 'haber', 'por', 'con', 'su', 'para', 'como', 'estar', 'tener', 'le', 'lo', 'todo', 'pero', 'más', 'hacer', 'o', 'poder', 'decir', 'este', 'ir', 'otro', 'ese', 'la', 'si', 'me', 'ya', 'ver', 'porque', 'dar', 'cuando', 'él', 'muy', 'sin', 'vez', 'mucho', 'saber', 'qué', 'sobre', 'mi', 'alguno', 'mismo', 'yo', 'también', 'hasta', 'año', 'dos', 'querer', 'entre', 'así', 'primero', 'desde', 'grande', 'eso', 'ni', 'nos', 'llegar', 'pasar', 'tiempo', 'ella', 'sí', 'día', 'uno', 'bien', 'poco', 'deber', 'entonces', 'poner', 'cosa', 'tanto', 'hombre', 'parecer', 'nuestro', 'tan', 'donde', 'ahora', 'parte', 'después', 'vida', 'quedar', 'siempre', 'creer', 'hablar', 'llevar', 'dejar', 'nada', 'cada', 'seguir', 'menos', 'nuevo', 'encontrar', 'algo', 'solo', 'decir', 'salir', 'volver', 'tomar', 'conocer', 'vivir', 'sentir', 'tratar', 'mirar', 'contar', 'empezar', 'esperar', 'buscar', 'existir', 'entrar', 'trabajar', 'escribir', 'perder', 'producir', 'ocurrir', 'entender', 'pedir', 'recibir', 'recordar', 'terminar', 'permitir', 'aparecer', 'conseguir', 'comenzar', 'servir', 'sacar', 'necesitar', 'mantener', 'resultar', 'leer', 'caer', 'cambiar', 'presentar', 'crear', 'abrir', 'considerar', 'oír', 'acabar', 'mil', 'contra', 'cual', 'durante', 'ellos', 'ellas', 'nosotros', 'vosotros', 'ustedes']),

    fr: new Set(['le', 'de', 'un', 'être', 'et', 'à', 'il', 'avoir', 'ne', 'je', 'son', 'que', 'se', 'qui', 'ce', 'dans', 'en', 'du', 'elle', 'au', 'pour', 'pas', 'que', 'vous', 'par', 'sur', 'faire', 'plus', 'dire', 'me', 'on', 'mon', 'lui', 'nous', 'comme', 'mais', 'pouvoir', 'avec', 'tout', 'y', 'aller', 'voir', 'en', 'bien', 'où', 'sans', 'tu', 'ou', 'leur', 'homme', 'si', 'deux', 'moi', 'autre', 'très', 'ce', 'notre', 'là', 'dont', 'même', 'elle', 'aussi', 'tous', 'leur', 'peu', 'encore', 'ces', 'donc', 'votre', 'mes', 'tes', 'ses', 'nos', 'vos', 'leurs']),

    de: new Set(['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich', 'des', 'auf', 'für', 'ist', 'im', 'dem', 'nicht', 'ein', 'eine', 'als', 'auch', 'es', 'an', 'werden', 'aus', 'er', 'hat', 'dass', 'sie', 'nach', 'wird', 'bei', 'einer', 'um', 'am', 'sind', 'noch', 'wie', 'einem', 'über', 'einen', 'so', 'zum', 'war', 'haben', 'nur', 'oder', 'aber', 'vor', 'zur', 'bis', 'mehr', 'durch', 'man', 'sein', 'wurde', 'sei', 'in', 'prozent', 'hatte', 'kann', 'gegen', 'vom', 'können', 'schon', 'wenn', 'habe', 'seine', 'mark', 'ihre', 'dann', 'unter', 'wir', 'soll', 'ich', 'eines', 'es', 'jahr', 'zwei', 'jahren', 'diese', 'dieser', 'wieder', 'keine', 'seinem', 'ob', 'dir', 'allen', 'großen', 'Jahre', 'weg', 'doch', 'sehr', 'selbst', 'schon', 'hier', 'bis', 'heute', 'da', 'ihm', 'gut', 'sowie', 'wohl', 'sondern', 'nun', 'ja', 'ihren', 'ihrem', 'ihr', 'uns', 'da', 'mann', 'frau', 'jetzt', 'machen', 'kommen', 'ganz', 'denn', 'müssen', 'teil', 'sagen', 'dies', 'zurück', 'weitere', 'dabei', 'jedoch', 'etwas', 'ohne', 'neue', 'weil', 'geben', 'gibt', 'gab', 'viel', 'wenig', 'alle', 'alles', 'nichts'])
};
