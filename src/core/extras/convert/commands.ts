// Command table for Phase 3 converters (`convert.*`).
import { type Command, type InputSpec, perText } from '../../command';
import { toggleJsonCsv } from './csv';
import { curlToGoHttp, toggleCurlFetch } from './curl';
import { envToK8sConfigMap, envToK8sSecret, toggleEnvJson } from './env';
import { jsonToGo } from './jsonToGo';
import { jsonToTs } from './jsonToTs';
import { jsonToZod } from './jsonToZod';
import { toggleQueryJson } from './queryString';

const RESOURCE_NAME_INPUT: InputSpec = { name: 'name', prompt: 'Kubernetes metadata.name', kind: 'text', defaultValue: 'app-env' };

type Spec = Omit<Command, 'group' | 'scope'>;

function define(spec: Spec): Command {
  return { ...spec, id: `convert.${spec.id}`, group: 'convert', scope: 'document' };
}

export const CONVERT_COMMANDS: readonly Command[] = [
  define({ id: 'jsonToGo', title: 'JSON -> Go struct', run: perText((text) => jsonToGo(text)) }),
  define({ id: 'jsonToTs', title: 'JSON -> TypeScript interface', run: perText(jsonToTs) }),
  define({ id: 'jsonToZod', title: 'JSON -> Zod schema', run: perText(jsonToZod) }),
  define({ id: 'jsonCsv', title: 'JSON <-> CSV', run: perText(toggleJsonCsv) }),
  define({ id: 'queryJson', title: 'Query string <-> JSON', run: perText(toggleQueryJson) }),
  define({ id: 'curlFetch', title: 'cURL <-> fetch()', run: perText(toggleCurlFetch) }),
  define({ id: 'curlToGoHttp', title: 'cURL -> Go net/http', run: perText(curlToGoHttp) }),
  define({ id: 'envJson', title: '.env <-> JSON', run: perText(toggleEnvJson) }),
  define({
    id: 'envToK8sConfigMap',
    title: '.env -> Kubernetes ConfigMap',
    inputs: [RESOURCE_NAME_INPUT],
    run: perText((text, ctx) => envToK8sConfigMap(text, ctx.args['name'])),
  }),
  define({
    id: 'envToK8sSecret',
    title: '.env -> Kubernetes Secret',
    inputs: [RESOURCE_NAME_INPUT],
    run: perText((text, ctx) => envToK8sSecret(text, ctx.args['name'])),
  }),
];
