import { parse } from 'acorn';

// A bounded data-expression interpreter. It never evaluates downloaded JS,
// creates runtime types from it, imports modules, or permits arbitrary calls.
const RETURN = Symbol('return');
const MATH = Symbol('math');
const ARRAY = Symbol('array');
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);

export function readDataConstant(source, name) {
  const ast = parse(source, { ecmaVersion: 'latest' });
  let steps = 0;
  const scope = (parent = null) => ({ values: new Map(), parent });
  const global = scope();
  const bindings = new Map(ast.body.filter((node) => node.type === 'VariableDeclaration').flatMap((node) => node.declarations).filter((node) => node.id.type === 'Identifier').map((node) => [node.id.name, node.init]));
  global.values.set('Math', MATH);
  global.values.set('Array', ARRAY);
  global.values.set('undefined', undefined);
  const lookup = (env, key) => {
    for (let current = env; current; current = current.parent) if (current.values.has(key)) return current;
    if (bindings.has(key)) {
      const expression = bindings.get(key);
      bindings.delete(key);
      global.values.set(key, evaluate(expression, global));
      return global;
    }
    throw Error(`Unbound data variable: ${key}`);
  };
  function runBlock(node, env) {
    const local = scope(env);
    for (const statement of node.body) {
      const result = statementValue(statement, local);
      if (result?.[RETURN]) return result;
    }
    return undefined;
  }
  function statementValue(node, env) {
    if (++steps > 3000000) throw Error('Data-expression budget exceeded');
    if (node.type === 'BlockStatement') return runBlock(node, env);
    if (node.type === 'ReturnStatement') return { [RETURN]: true, value: evaluate(node.argument, env) };
    if (node.type === 'VariableDeclaration') {
      for (const declaration of node.declarations) {
        if (declaration.id.type !== 'Identifier') throw Error('Unsupported data binding');
        env.values.set(declaration.id.name, declaration.init ? evaluate(declaration.init, env) : undefined);
      }
      return undefined;
    }
    if (node.type === 'IfStatement') return evaluate(node.test, env) ? statementValue(node.consequent, env) : node.alternate ? statementValue(node.alternate, env) : undefined;
    if (node.type === 'ExpressionStatement') { evaluate(node.expression, env); return undefined; }
    throw Error(`Unsupported data statement: ${node.type}`);
  }
  function invoke(callback, args) {
    if (callback?.kind !== 'data-callback') throw Error('Only data callbacks are allowed');
    const env = scope(callback.env);
    env.callback = true;
    callback.params.forEach((parameter, i) => {
      if (parameter.type !== 'Identifier') throw Error('Unsupported callback parameter');
      env.values.set(parameter.name, args[i]);
    });
    return callback.body.type === 'BlockStatement' ? runBlock(callback.body, env)?.value : evaluate(callback.body, env);
  }
  function evaluate(node, env) {
    if (!node) return undefined;
    if (++steps > 3000000) throw Error('Data-expression budget exceeded');
    switch (node.type) {
      case 'Literal': return node.value;
      case 'Identifier': return lookup(env, node.name).values.get(node.name);
      case 'ArrayExpression': return node.elements.map((element) => element ? evaluate(element, env) : null);
      case 'ObjectExpression': {
        const object = Object.create(null);
        for (const property of node.properties) {
          if (property.type !== 'Property' || property.kind !== 'init' || property.computed) throw Error('Unsupported data property');
          const key = property.key.name ?? property.key.value;
          if (forbidden.has(key)) throw Error('Forbidden data property');
          // Explanatory prose is not mirrored; this importer only needs facts.
          if (key === 'description' || key === 'fullDescription') continue;
          object[key] = evaluate(property.value, env);
        }
        return object;
      }
      case 'ArrowFunctionExpression': return { kind: 'data-callback', params: node.params, body: node.body, env };
      case 'TemplateLiteral': return node.quasis.map((part, i) => part.value.cooked + (i < node.expressions.length ? String(evaluate(node.expressions[i], env)) : '')).join('');
      case 'ConditionalExpression': return evaluate(node.test, env) ? evaluate(node.consequent, env) : evaluate(node.alternate, env);
      case 'LogicalExpression': {
        const left = evaluate(node.left, env);
        if (node.operator === '&&') return left && evaluate(node.right, env);
        if (node.operator === '||') return left || evaluate(node.right, env);
        if (node.operator === '??') return left ?? evaluate(node.right, env);
        throw Error('Unsupported data logical operator');
      }
      case 'UnaryExpression': {
        const value = evaluate(node.argument, env);
        if (node.operator === '-') return -value;
        if (node.operator === '+') return +value;
        if (node.operator === '!') return !value;
        throw Error('Unsupported data unary operator');
      }
      case 'BinaryExpression': {
        const a = evaluate(node.left, env), b = evaluate(node.right, env);
        switch (node.operator) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b;
          case '/': return a / b; case '%': return a % b; case '**': return a ** b;
          case '===': return a === b; case '!==': return a !== b;
          case '==': return a == b; case '!=': return a != b;
          case '>': return a > b; case '>=': return a >= b; case '<': return a < b; case '<=': return a <= b;
          default: throw Error('Unsupported data binary operator');
        }
      }
      case 'AssignmentExpression': {
        if (node.left.type !== 'Identifier' || !['=', '+=', '-=', '*=', '/='].includes(node.operator)) throw Error('Only local data assignments are allowed');
        let value = evaluate(node.right, env);
        let owner;
        try { owner = lookup(env, node.left.name); }
        catch {
          // Legacy tables use a few implicit variables. Contain them inside
          // this row's callback instead of ever assigning host globals.
          for (let current = env; current; current = current.parent) if (current.callback) { owner = current; break; }
          if (!owner) throw Error('Assignment outside a data callback');
        }
        if (node.operator !== '=') {
          const previous = owner.values.get(node.left.name);
          value = node.operator === '+=' ? previous + value : node.operator === '-=' ? previous - value : node.operator === '*=' ? previous * value : previous / value;
        }
        owner.values.set(node.left.name, value);
        return value;
      }
      case 'MemberExpression': {
        const object = evaluate(node.object, env), key = node.computed ? evaluate(node.property, env) : node.property.name;
        if (forbidden.has(String(key))) throw Error('Forbidden data property');
        if ((Array.isArray(object) || typeof object === 'string') && (key === 'length' || /^\d+$/.test(String(key)))) return object[key];
        if (object && Object.hasOwn(object, key)) return object[key];
        throw Error('Unsupported data member');
      }
      case 'CallExpression': {
        const args = node.arguments.map((argument) => evaluate(argument, env));
        if (node.callee.type === 'Identifier') {
          const callable = evaluate(node.callee, env);
          if (callable === ARRAY) {
            if (args.length !== 1 || !Number.isInteger(args[0]) || args[0] < 0 || args[0] > 256) throw Error('Invalid data array size');
            return Array(args[0]).fill(undefined);
          }
          return invoke(callable, args);
        }
        if (node.callee.type !== 'MemberExpression' || node.callee.computed) throw Error('Unsupported data call');
        const receiver = evaluate(node.callee.object, env), method = node.callee.property.name;
        if (receiver === MATH && ['floor', 'ceil', 'round', 'min', 'max', 'abs', 'pow'].includes(method) && args.every((a) => typeof a === 'number')) return Math[method](...args);
        if (typeof receiver === 'number' && method === 'toFixed' && args.length === 1 && args[0] >= 0 && args[0] <= 6) return receiver.toFixed(args[0]);
        if (Array.isArray(receiver) && receiver.length <= 256) {
          if (method === 'fill') return receiver.fill(args[0]);
          if (method === 'map') return receiver.map((value, index) => invoke(args[0], [value, index]));
          if (method === 'concat') return receiver.concat(...args);
          if (method === 'slice') return receiver.slice(...args);
        }
        throw Error(`Unsupported data method: ${method}`);
      }
      default: throw Error(`Unsupported data expression: ${node.type}`);
    }
  }
  const declarations = ast.body.filter((node) => node.type === 'VariableDeclaration').flatMap((node) => node.declarations);
  const target = declarations.find((declaration) => declaration.id.name === name);
  if (!target) throw Error(`Missing data constant: ${name}`);
  return evaluate(target.init, global);
}

export function readNestedDataValue(source, functionName, name, args = null) {
  const ast = parse(source, { ecmaVersion: 'latest' });
  let target;
  function find(node) {
    if (!node || typeof node !== 'object' || target) return;
    if (node.type === 'FunctionExpression' && node.id?.name === functionName) { target = node; return; }
    for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(find); else if (value && typeof value === 'object') find(value);
  }
  find(ast);
  if (!target || !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name)) throw Error('Missing nested data scope');
  const declarations = target.body.body.filter((node) => node.type === 'VariableDeclaration').map((node) => source.slice(node.start, node.end)).join('\n');
  return args === null ? readDataConstant(declarations, name) : readDataConstant(declarations + `\nconst __result = ${name}(${args.map((a) => JSON.stringify(a)).join(',')});`, '__result');
}
