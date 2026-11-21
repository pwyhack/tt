import { RELATIONS, TECHNOLOGIES } from '../src/data.ts'
import { validateGraph } from '../src/ontology.ts'

const errors = validateGraph(TECHNOLOGIES, RELATIONS)
if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  const documented = RELATIONS.filter((relation) => relation.status === 'documented').length
  console.log(`Valid DAG with ${TECHNOLOGIES.length} technologies and ${RELATIONS.length} relations (${documented} documented).`)
}
