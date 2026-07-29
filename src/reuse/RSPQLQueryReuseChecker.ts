import { ParsedQuery } from "../parser/ParsedQuery";
import { parse } from "../parser/RSPQLParser";
import { DataFactory, Quad } from "rdf-data-factory";
import { isomorphic } from "rdf-isomorphic";

const factory = new DataFactory();
const SparqlParser = require("sparqljs").Parser;
const sparqlParser = new SparqlParser();

/**
 * Checks whether the candidate query can reuse the execution/results of the
 * existing query under this checker's supported structural conditions.
 * A return value of `true` means the implemented reuse conditions passed. It is
 * not a proof of general semantic equivalence for arbitrary RSP-QL queries.
 * @param {string} existingQuery - The existing RSP-QL query execution to compare against.
 * @param {string} candidateQuery - The candidate RSP-QL query that may reuse it.
 * @returns {boolean} - True when the implemented reuse conditions pass, otherwise false.
 */
export function canReuseQuery(existingQuery: string, candidateQuery: string): boolean {
    const existingQueryParsed = parse(existingQuery);
    const candidateQueryParsed = parse(candidateQuery);

    if (
        checkIfStreamParametersMatch(existingQueryParsed, candidateQueryParsed) &&
        checkIfWindowNamesMatch(existingQueryParsed, candidateQueryParsed)
    ) {
        const existingQueryBasicGraphPattern = generateBasicGraphPatternQuads(existingQueryParsed.sparql);
        const candidateQueryBasicGraphPattern = generateBasicGraphPatternQuads(candidateQueryParsed.sparql);
        return areBasicGraphPatternsIsomorphic(
            existingQueryBasicGraphPattern,
            candidateQueryBasicGraphPattern,
        );
    }

    return false;
}

/**
 * @deprecated Use canReuseQuery(existingQuery, candidateQuery) instead.
 */
export const is_isomorphic = canReuseQuery;

/**
 * Compares the first parsed stream/window definition for stream IRI, width, and slide.
 * @param {ParsedQuery} existingQueryParsed - The parsed existing query.
 * @param {ParsedQuery} candidateQueryParsed - The parsed candidate query.
 * @returns {boolean} - True when the checked stream parameters match.
 */
function checkIfStreamParametersMatch(
    existingQueryParsed: ParsedQuery,
    candidateQueryParsed: ParsedQuery,
): boolean {
    return (
        existingQueryParsed.s2r[0].stream_name === candidateQueryParsed.s2r[0].stream_name &&
        existingQueryParsed.s2r[0].width === candidateQueryParsed.s2r[0].width &&
        existingQueryParsed.s2r[0].slide === candidateQueryParsed.s2r[0].slide
    );
}

/**
 * Compares the first parsed window name in each query.
 * @param {ParsedQuery} existingQueryParsed - The parsed existing query.
 * @param {ParsedQuery} candidateQueryParsed - The parsed candidate query.
 * @returns {boolean} - True when the checked window names match exactly.
 */
function checkIfWindowNamesMatch(
    existingQueryParsed: ParsedQuery,
    candidateQueryParsed: ParsedQuery,
): boolean {
    return existingQueryParsed.s2r[0].window_name === candidateQueryParsed.s2r[0].window_name;
}

/**
 * Generates RDF quads from the first extracted basic graph pattern in the
 * parsed SPARQL query structure.
 * @param {string} query - The rewritten SPARQL query text.
 * @returns {Quad[]} - Quads generated from the first extracted basic graph pattern.
 */
export function generateBasicGraphPatternQuads(query: string): Quad[] {
    const sparqlParsed = sparqlParser.parse(query);
    const basicGraphPattern = sparqlParsed.where[0].patterns[0].triples;
    return convertBasicGraphPatternToGraph(basicGraphPattern);
}

/**
 * Converts a SPARQL basic graph pattern into a quad array for RDF graph comparison.
 * @param {any} basicGraphPattern - The extracted SPARQL basic graph pattern triples.
 * @returns {Quad[]} - Quads for RDF graph comparison.
 */
export function convertBasicGraphPatternToGraph(basicGraphPattern: any): Quad[] {
    const graph: Quad[] = [];

    for (let index = 0; index < basicGraphPattern.length; index++) {
        let subject = basicGraphPattern[index].subject;
        let predicate = basicGraphPattern[index].predicate;
        let object = basicGraphPattern[index].object;

        if (subject.termType === "Variable") {
            subject = factory.blankNode(subject.value);
        }
        if (object.termType === "Variable") {
            object = factory.blankNode(object.value);
        }
        if (predicate.termType === "Variable") {
            predicate = factory.blankNode(predicate.value);
        }

        graph.push(factory.quad(subject, predicate, object));
    }

    return graph;
}

/**
 * Checks RDF graph isomorphism for the extracted basic graph patterns.
 * @param {Quad[]} existingQueryBasicGraphPattern - The existing query BGP as quads.
 * @param {Quad[]} candidateQueryBasicGraphPattern - The candidate query BGP as quads.
 * @returns {boolean} - True when the extracted RDF graphs are isomorphic.
 */
function areBasicGraphPatternsIsomorphic(
    existingQueryBasicGraphPattern: Quad[],
    candidateQueryBasicGraphPattern: Quad[],
): boolean {
    return isomorphic(existingQueryBasicGraphPattern, candidateQueryBasicGraphPattern);
}
