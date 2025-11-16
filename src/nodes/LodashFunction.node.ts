import {
    IExecuteFunctions,
    INodeExecutionData,
    INodeType,
    INodeTypeDescription,
    INodePropertyOptions,
    ILoadOptionsFunctions,
} from 'n8n-workflow';

import * as _ from 'lodash';

// ======================================================
// FULL LIST LODASH CATEGORIES — NO PLACEHOLDERS
// ======================================================
const LODASH_CATEGORIES = {
    array: [
        'chunk', 'compact', 'concat', 'difference', 'differenceBy', 'differenceWith',
        'drop', 'dropRight', 'dropRightWhile', 'dropWhile', 'fill', 'findIndex',
        'findLastIndex', 'first', 'flatten', 'flattenDeep', 'flattenDepth', 'fromPairs',
        'head', 'indexOf', 'initial', 'intersection', 'intersectionBy', 'intersectionWith',
        'join', 'last', 'lastIndexOf', 'nth', 'pull', 'pullAll', 'pullAllBy', 'pullAllWith',
        'pullAt', 'remove', 'reverse', 'slice', 'sortedIndex', 'sortedIndexBy',
        'sortedIndexOf', 'sortedLastIndex', 'sortedLastIndexBy', 'sortedLastIndexOf',
        'sortedUniq', 'sortedUniqBy', 'tail', 'take', 'takeRight', 'takeRightWhile',
        'takeWhile', 'union', 'unionBy', 'unionWith', 'uniq', 'uniqBy', 'uniqWith',
        'unzip', 'unzipWith', 'without', 'xor', 'xorBy', 'xorWith', 'zip', 'zipObject',
        'zipObjectDeep', 'zipWith'
    ],

    collection: [
        'countBy', 'each', 'eachRight', 'every', 'filter', 'find', 'findLast',
        'flatMap', 'flatMapDeep', 'flatMapDepth', 'forEach', 'forEachRight', 'groupBy',
        'includes', 'invokeMap', 'keyBy', 'map', 'orderBy', 'partition', 'reduce',
        'reduceRight', 'reject', 'sample', 'sampleSize', 'shuffle', 'size', 'some',
        'sortBy'
    ],

    object: [
        'assign', 'assignIn', 'assignInWith', 'assignWith', 'at', 'create', 'defaults',
        'defaultsDeep', 'entries', 'entriesIn', 'extend', 'extendWith', 'findKey',
        'findLastKey', 'forIn', 'forInRight', 'forOwn', 'forOwnRight', 'functions',
        'functionsIn', 'get', 'has', 'hasIn', 'invert', 'invertBy', 'invoke', 'keys',
        'keysIn', 'mapKeys', 'mapValues', 'merge', 'mergeWith', 'omit', 'omitBy',
        'pick', 'pickBy', 'result', 'set', 'setWith', 'toPairs', 'toPairsIn',
        'transform', 'unset', 'update', 'updateWith', 'values', 'valuesIn'
    ],

    string: [
        'camelCase', 'capitalize', 'deburr', 'endsWith', 'escape', 'escapeRegExp',
        'kebabCase', 'lowerCase', 'lowerFirst', 'pad', 'padEnd', 'padStart',
        'parseInt', 'repeat', 'replace', 'snakeCase', 'split', 'startCase',
        'startsWith', 'template', 'toLower', 'toUpper', 'trim', 'trimEnd',
        'trimStart', 'truncate', 'unescape', 'upperCase', 'upperFirst', 'words'
    ],

    number: [
        'clamp', 'inRange', 'random'
    ],

    math: [
        'add', 'ceil', 'divide', 'floor', 'max', 'maxBy', 'mean', 'meanBy',
        'min', 'minBy', 'multiply', 'round', 'subtract', 'sum', 'sumBy'
    ],

    util: [
        'attempt', 'constant', 'defaultTo', 'identity', 'matches', 'matchesProperty',
        'method', 'methodOf', 'noop', 'nthArg', 'over', 'overEvery', 'overSome',
        'property', 'propertyOf', 'range', 'rangeRight', 'times', 'toPath', 'uniqueId'
    ],
};

// ======================================================
// Convert to options list (not used anymore for UI, but kept for fallback)
// ======================================================
function getAllMethods(): INodePropertyOptions[] {
    const list: INodePropertyOptions[] = [];

    for (const [category, funcs] of Object.entries(LODASH_CATEGORIES)) {
        for (const fn of funcs) {
            list.push({
                name: `${fn} (${category})`,
                value: fn,
                description: `Run lodash.${fn}() from category "${category}"`,
            });
        }
    }

    return list.sort((a, b) => a.name.localeCompare(b.name));
}

// ======================================================
// Detect category of lodash function
// ======================================================
function getFunctionCategory(funcName: string): string {
    for (const [category, list] of Object.entries(LODASH_CATEGORIES)) {
        if (list.includes(funcName)) return category;
    }
    return 'unknown';
}

// ======================================================
// Parse JSON-like additional arguments
// ======================================================
function parseArguments(str: string = ""): any[] {
    if (!str.trim()) return [];

    try {
        const parsed = JSON.parse(str);
        return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
        return [str];
    }
}

// ======================================================
// Execute lodash function
// ======================================================
function executeLodash(functionName: string, input: any, args: any[]) {
    const method = (_ as any)[functionName];

    if (!method || typeof method !== "function") {
        throw new Error(`Lodash method "${functionName}" tidak ditemukan.`);
    }

    return method(input, ...args);
}

// ======================================================
// NODE DEFINITION
// ======================================================
export class LodashFunction implements INodeType {

    description: INodeTypeDescription = {
        displayName: 'Lodash Function',
        name: 'lodashFunction',
        group: ['transform'],
        version: 1,
        icon: 'file:icon2.svg',
        description: 'Execute a Lodash function',
        defaults: { name: 'Lodash Function' },
        inputs: ['main'],
        outputs: ['main'],

        properties: [
            // ---------------------------------------------
            // CATEGORY SELECTOR
            // ---------------------------------------------
            {
                displayName: 'Category',
                name: 'category',
                type: 'options',
                default: 'string',
                options: Object.keys(LODASH_CATEGORIES).map(cat => ({
                    name: cat.charAt(0).toUpperCase() + cat.slice(1),
                    value: cat,
                })),
            },

            // ---------------------------------------------
            // FUNCTION FILTERED BY CATEGORY
            // ---------------------------------------------
            {
                displayName: 'Function',
                name: 'function',
                type: 'options',
                typeOptions: {
                    loadOptionsMethod: 'getLodashMethodsByCategory',
                    loadOptionsDependsOn: ['category'],
                },
                default: '',
                required: true,
            },

            {
                displayName: 'Input Source',
                name: 'inputSource',
                type: 'options',
                default: 'fullItem',
                options: [
                    { name: 'Full Item', value: 'fullItem' },
                    { name: 'Specific Field', value: 'field' },
                    { name: 'Custom Expression', value: 'expression' }
                ]
            },

            {
                displayName: 'Field Name',
                name: 'fieldName',
                type: 'string',
                displayOptions: {
                    show: { inputSource: ['field'] },
                },
                default: '',
            },

            {
                displayName: 'Custom Expression',
                name: 'customExpression',
                type: 'string',
                displayOptions: {
                    show: { inputSource: ['expression'] },
                },
                default: '',
            },

            {
                displayName: 'Additional Arguments (JSON)',
                name: 'additionalArgs',
                type: 'string',
                default: '',
            },

            {
                displayName: 'Output Field',
                name: 'outputField',
                type: 'string',
                default: 'result',
            },

            {
                displayName: 'Keep Input Data',
                name: 'keepInputData',
                type: 'boolean',
                default: true,
            },
        ],
    };

    // ======================================================
    // LOAD OPTIONS
    // ======================================================
    methods = {
        loadOptions: {
            async getLodashMethods(this: ILoadOptionsFunctions) {
                return getAllMethods();
            },

            async getLodashMethodsByCategory(this: ILoadOptionsFunctions) {
                const category = this.getNodeParameter('category', 0) as string;

                const list = (LODASH_CATEGORIES as any)[category] || [];

                return list.map((fn: string) => ({
                    name: fn,
                    value: fn,
                    description: `Run lodash.${fn}()`,
                }));
            },
        },
    };

    // ======================================================
    // EXECUTE
    // ======================================================
    async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
        const items = this.getInputData();
        const returnData: INodeExecutionData[] = [];

        for (let i = 0; i < items.length; i++) {
            let inputData: any;

            const fn = this.getNodeParameter('function', i) as string;
            const inputSource = this.getNodeParameter('inputSource', i) as string;
            const outputField = this.getNodeParameter('outputField', i) as string;
            const additionalArgsStr = this.getNodeParameter('additionalArgs', i) as string;
            const keep = this.getNodeParameter('keepInputData', i) as boolean;

            const category = getFunctionCategory(fn);

            // ---------------------------------------------
            // Resolve input data
            // ---------------------------------------------
            switch (inputSource) {
                case 'fullItem':
                    inputData = items[i].json;
                    break;

                case 'field':
                    const field = this.getNodeParameter('fieldName', i) as string;
                    inputData = _.get(items[i].json, field);

                    if (inputData === undefined) {
                        throw new Error(`Field "${field}" tidak ditemukan pada item.`);
                    }
                    break;

                case 'expression':
                    const expr = this.getNodeParameter('customExpression', i) as string;
                    inputData = this.evaluateExpression(expr, i);
                    break;
            }

            // ---------------------------------------------
            // Validate input by category
            // ---------------------------------------------
            if (category === 'string') {
                if (typeof inputData !== 'string') {
                    throw new Error(
                        `Function "${fn}" adalah fungsi STRING, tetapi input bukan string. Input: ${JSON.stringify(inputData)}`
                    );
                }
            }

            // ---------------------------------------------
            // Parse additional args
            // ---------------------------------------------
            const args = parseArguments(additionalArgsStr);

            // ---------------------------------------------
            // Execute lodash
            // ---------------------------------------------
            const result = executeLodash(fn, inputData, args);

            // ---------------------------------------------
            // Build output
            // ---------------------------------------------
            const newItem = keep ? { ...items[i].json } : {};
            _.set(newItem, outputField, result);

            returnData.push({ json: newItem });
        }

        return [returnData];
    }
}

// ======================================================
// Malik Kurosaki
// ======================================================