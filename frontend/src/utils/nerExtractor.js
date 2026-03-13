/**
 * NER (Named Entity Recognition) Extractor
 * 
 * Extracts entities from text using pattern matching:
 * - Persons (capitalized names)
 * - Organizations (companies, institutions)
 * - Dates (various formats)
 * - Locations (cities, countries)
 */

/**
 * Extract named entities from text
 * @param {string} text - Document text
 * @returns {Object} Object with arrays of entities by type
 */
export function extractEntities(text) {
    if (!text || text.trim().length === 0) {
        return {
            persons: [],
            organizations: [],
            dates: [],
            locations: []
        };
    }

    const entities = {
        persons: extractPersons(text),
        organizations: extractOrganizations(text),
        dates: extractDates(text),
        locations: extractLocations(text)
    };

    return entities;
}

/**
 * Extract person names (capitalized words, 2-3 words)
 */
function extractPersons(text) {
    const persons = new Set();

    // Pattern: Capitalized First Last (e.g., "John Smith", "Mary Jane Doe")
    const namePattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b/g;
    const matches = text.match(namePattern) || [];

    // Common titles to filter out
    const titles = new Set(['The', 'This', 'That', 'These', 'Those', 'When', 'Where', 'What', 'Which', 'Who', 'How', 'Why']);

    matches.forEach(match => {
        const words = match.split(' ');
        // Filter out common words and ensure it's likely a name
        if (words.length >= 2 && !titles.has(words[0]) && match.length > 5) {
            persons.add(match);
        }
    });

    return Array.from(persons).slice(0, 10); // Limit to 10
}

/**
 * Extract organization names
 */
function extractOrganizations(text) {
    const orgs = new Set();

    // Common organization suffixes
    const orgPatterns = [
        /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:Inc|LLC|Ltd|Corp|Corporation|Company|Co|Group|Foundation|Institute|University|College)\b/gi,
        /\b(?:Google|Microsoft|Apple|Amazon|Facebook|Meta|Tesla|Netflix|IBM|Oracle|Intel|Adobe|Salesforce|Twitter|LinkedIn)\b/gi,
    ];

    orgPatterns.forEach(pattern => {
        const matches = text.match(pattern) || [];
        matches.forEach(match => {
            if (match.length > 3) {
                orgs.add(match.trim());
            }
        });
    });

    return Array.from(orgs).slice(0, 10); // Limit to 10
}

/**
 * Extract dates in various formats
 */
function extractDates(text) {
    const dates = new Set();

    // Date patterns
    const datePatterns = [
        // MM/DD/YYYY or DD/MM/YYYY
        /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
        // YYYY-MM-DD
        /\b\d{4}-\d{1,2}-\d{1,2}\b/g,
        // Month DD, YYYY (e.g., "January 15, 2024")
        /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/gi,
        // DD Month YYYY (e.g., "15 January 2024")
        /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/gi,
        // Short month format (e.g., "Jan 15, 2024")
        /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}\b/gi,
    ];

    datePatterns.forEach(pattern => {
        const matches = text.match(pattern) || [];
        matches.forEach(match => dates.add(match.trim()));
    });

    return Array.from(dates).slice(0, 10); // Limit to 10
}

/**
 * Extract location names (cities, countries)
 */
function extractLocations(text) {
    const locations = new Set();

    // Common locations (can be expanded)
    const locationPatterns = [
        /\b(?:New York|Los Angeles|Chicago|Houston|Phoenix|Philadelphia|San Antonio|San Diego|Dallas|San Jose|Austin|Jacksonville|San Francisco|Seattle|Denver|Washington|Boston|Portland|Las Vegas|Miami|Atlanta)\b/gi,
        /\b(?:United States|USA|UK|United Kingdom|Canada|Australia|Germany|France|Italy|Spain|Japan|China|India|Brazil|Mexico|Russia|South Africa)\b/gi,
        /\b(?:California|Texas|Florida|New York|Pennsylvania|Illinois|Ohio|Georgia|North Carolina|Michigan)\b/gi,
    ];

    locationPatterns.forEach(pattern => {
        const matches = text.match(pattern) || [];
        matches.forEach(match => locations.add(match.trim()));
    });

    return Array.from(locations).slice(0, 10); // Limit to 10
}

/**
 * Format entities for display
 * Returns a flat array of entity objects with type and value
 */
export function formatEntitiesForDisplay(entities) {
    const formatted = [];

    // Add persons
    entities.persons.forEach(person => {
        formatted.push({ type: 'person', value: person, icon: '👤' });
    });

    // Add organizations
    entities.organizations.forEach(org => {
        formatted.push({ type: 'org', value: org, icon: '🏢' });
    });

    // Add dates
    entities.dates.forEach(date => {
        formatted.push({ type: 'date', value: date, icon: '📅' });
    });

    // Add locations
    entities.locations.forEach(location => {
        formatted.push({ type: 'location', value: location, icon: '📍' });
    });

    return formatted;
}
