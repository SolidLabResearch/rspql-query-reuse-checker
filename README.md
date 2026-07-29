# RSP-QL Query Reuse Checker

This package checks whether two RSP-QL queries satisfy the currently supported
conditions for reusing an existing continuous-query execution.

The implementation compares:

- the first parsed stream/window definition in `s2r[0]` for stream IRI, window
  width, window slide, and window name;
- the first extracted RDF basic graph pattern from the parsed SPARQL structure,
  using RDF graph isomorphism for structural comparison.

The checker is intentionally conservative in some places and incomplete in
others. A `true` result means the implemented reuse conditions passed. It is not
a proof of general semantic equivalence for arbitrary RSP-QL queries.

## Coverage

[![Coverage Status](https://img.shields.io/badge/coverage-98%25-brightgreen)](coverage.html)

## Installation

```bash
npm install rspql-query-reuse-checker
```

## Usage

```ts
import { canReuseQuery } from "rspql-query-reuse-checker";

const existingQuery = `
PREFIX ex: <https://example.org/>
PREFIX : <https://rsp.js/>
REGISTER RStream <output> AS
SELECT (AVG(?temp) AS ?avgTemp)
FROM NAMED WINDOW :w1 ON STREAM <https://streams.example.org/temperature> [RANGE 10 STEP 2]
WHERE {
  WINDOW :w1 {
    ?sensor ex:hasTemperature ?temp .
    ?sensor ex:locatedIn ex:roomA .
  }
}`;

const candidateQuery = `
PREFIX ex: <https://example.org/>
PREFIX : <https://rsp.js/>
REGISTER RStream <output> AS
SELECT (AVG(?value) AS ?avgTemp)
FROM NAMED WINDOW :w1 ON STREAM <https://streams.example.org/temperature> [RANGE 10 STEP 2]
WHERE {
  WINDOW :w1 {
    ?device ex:locatedIn ex:roomA .
    ?device ex:hasTemperature ?value .
  }
}`;

const reusable = canReuseQuery(existingQuery, candidateQuery);
// Expected: true, because the first window definition matches and the first
// extracted basic graph patterns are RDF-isomorphic under variable renaming.
```

## Supported Scope

Based on the current code, the checker evaluates only these conditions:

- it parses `FROM NAMED WINDOW` entries and compares only `s2r[0]`;
- it requires exact equality of the first window name, stream IRI, range, and
  step values;
- it parses the rewritten SPARQL query and compares only
  `where[0].patterns[0].triples`;
- it uses `rdf-isomorphic` for that extracted RDF graph comparison, so variable
  renaming inside the compared basic graph pattern may still match.

## Limitations

- It does not compare additional `FROM NAMED WINDOW` clauses beyond `s2r[0]`.
- It does not compare additional `WHERE` patterns beyond `where[0].patterns[0]`.
- It assumes the first extracted `WHERE` pattern contains a `triples` array.
  Queries outside that shape may throw during checking.
- It currently requires exact equality of the first window name, even though a
  local alias may be syntactic rather than semantic for reuse.
- It does not compare the registered output stream, projection variables, or
  aggregation function before returning `true`.
- It is not a complete semantic-equivalence checker for arbitrary RSP-QL.

## Migration

`is_isomorphic` is retained temporarily as a deprecated alias for
`canReuseQuery(existingQuery, candidateQuery)`.

## License

This code is copyrighted by [Ghent University - imec](https://www.ugent.be/ea/idlab/en)
and released under the [MIT Licence](./LICENCE).

## Contact

For any questions, please contact [Kush](mailto:kushbisen@proton.me).
