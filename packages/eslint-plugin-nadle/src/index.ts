import Fs from "node:fs";
import Path from "node:path";

import { type TSESLint } from "@typescript-eslint/utils";

// we can't natively import package.json as tsc will copy it into lib/
const {
	name: packageName,
	version: packageVersion
	// eslint-disable-next-line @typescript-eslint/no-require-imports
} = require("../package.json") as { name: string; version: string };

type RuleModule = TSESLint.RuleModule<string, unknown[]> & {
	meta: Required<Pick<TSESLint.RuleMetaData<string, unknown[]>, "docs">>;
};

const NADLE = "nadle";

// copied from https://github.com/babel/babel/blob/d8da63c929f2d28c401571e2a43166678c555bc4/packages/babel-helpers/src/helpers.js#L602-L606
const interopRequireDefault = (obj: any): { default: any } => (obj && obj.__esModule ? obj : { default: obj });

const importDefault = (moduleName: string) =>
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	interopRequireDefault(require(moduleName)).default;

const rulesDir = Path.join(__dirname, "rules");

const rules = Object.fromEntries(
	Fs.readdirSync(rulesDir)
		.map((rule) => Path.parse(rule).name)
		.map((rule) => [rule, importDefault(Path.join(rulesDir, rule)) as RuleModule])
);

const allRules = Object.fromEntries<TSESLint.Linter.RuleLevel>(
	Object.entries(rules)
		.filter(([, rule]) => !rule.meta.deprecated)
		.map(([name]) => [`${NADLE}/${name}`, "error"])
);

const plugin = {
	rules,
	configs: {},
	meta: {
		name: packageName,
		version: packageVersion
	}
};

const createFlatConfig = (rules: Record<string, TSESLint.Linter.RuleLevel>) => ({
	rules,
	languageOptions: {},
	plugins: { [NADLE]: plugin }
});

plugin.configs = {
	all: createFlatConfig(allRules)
};

export = plugin;
