import { canReuseQuery, is_isomorphic } from "./RSPQLQueryReuseChecker";

describe("RSP-QL query reuse checker", () => {
    const existingQuery = `
        PREFIX saref: <https://saref.etsi.org/core/>
        PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
        PREFIX : <https://rsp.js/>
        REGISTER RStream <output> AS
        SELECT (AVG(?o) AS ?averageHR1)
        FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
        WHERE {
            WINDOW :w1 {
                ?s saref:hasValue ?o .
                ?s saref:relatesToProperty dahccsensors:wearable.heartRate .
            }
        }
    `;

    it("accepts structurally matching queries when RDF graph isomorphism permits variable renaming", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(true);
    });

    it("rejects different stream identifiers", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant2/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("rejects different window widths", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 20 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("rejects different window slides", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 5]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("rejects different window names under the current checker restriction", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w2 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("rejects structurally different basic graph patterns", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?timestamp) AS ?averageTimestamp)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 { ?s saref:hasTimestamp ?timestamp . }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("rejects candidate queries when RDF graph isomorphism does not hold", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject ?p dahccsensors:wearable.heartRate .
                    ?subject ?p ?object .
                }
            }
        `;

        expect(canReuseQuery(existingQuery, candidateQuery)).toBe(false);
    });

    it("preserves the deprecated is_isomorphic alias", () => {
        const candidateQuery = `
            PREFIX saref: <https://saref.etsi.org/core/>
            PREFIX dahccsensors: <https://dahcc.idlab.ugent.be/Homelab/SensorsAndActuators/>
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?object) AS ?averageHR1)
            FROM NAMED WINDOW :w1 ON STREAM <http://localhost:3000/dataset_participant1/data/> [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 {
                    ?subject saref:relatesToProperty dahccsensors:wearable.heartRate .
                    ?subject saref:hasValue ?object .
                }
            }
        `;

        expect(is_isomorphic(existingQuery, candidateQuery)).toBe(true);
    });

    it("throws for malformed or unsupported queries, consistent with the current parser behavior", () => {
        const malformedCandidateQuery = `
            PREFIX : <https://rsp.js/>
            REGISTER RStream <output> AS
            SELECT (AVG(?v) as ?avgTemp)
            FROM NAMED WINDOW :w1 ON STREAM :stream1 [RANGE 10 STEP 2]
            WHERE {
                WINDOW :w1 { ?sensor :value ?v ; :measurement: ?m }
        `;

        expect(() => canReuseQuery(existingQuery, malformedCandidateQuery)).toThrow();
    });
});
