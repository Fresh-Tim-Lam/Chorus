#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
      }
      return new _Code(code);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str2(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str2;
    function addCodeArg(code, arg) {
      if (arg instanceof _Code)
        code.push(...arg._items);
      else if (arg instanceof Name)
        code.push(arg);
      else
        code.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str2`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix) {
        return new code_1.Name(this._newName(prefix));
      }
      _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
      }
      _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
          throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return this._names[prefix] = { prefix, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
      }
      getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
          if (name.scopePath === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return (0, code_1._)`${scopeName}${name.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
          if (name.value === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return name.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
          const vs = values[prefix];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
          vs.forEach((name) => {
            if (nameSet.has(name))
              return;
            nameSet.set(name, UsedValueState.Started);
            let c = valueCode(name);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
              code = (0, code_1._)`${code}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name);
            }
            nameSet.set(name, UsedValueState.Completed);
          });
        }
        return code;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code) {
        super();
        this.code = code;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i].optimizeNodes();
          if (Array.isArray(n))
            nodes.splice(i, 1, ...n);
          else if (n)
            nodes[i] = n;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i];
          if (n.optimizeNames(names, constants))
            continue;
          subtractNames(names, n.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code += "else " + this.else.render(opts);
        return code;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
          code += this.catch.render(opts);
        if (this.finally)
          code += this.finally.render(opts);
        return code;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix) {
        return this._scope.name(prefix);
      }
      // reserves unique name in the external scope
      scopeName(prefix) {
        return this._extScope.name(prefix);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
        vs.add(name);
        return name;
      }
      getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
          if (code.length > 1)
            code.push(",");
          code.push(key);
          if (key !== value || this.opts.es5) {
            code.push(":");
            (0, code_1.addCodeArg)(code, value);
          }
        }
        code.push("}");
        return new code_1._Code(code);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name, (0, code_1._)`${arr}[${i}]`);
            forBody(name);
          });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
          this.code(body).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n = 1) {
        while (n-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || N2 && n instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n) {
        const c = constants[n.str];
        if (c === void 0 || names[n.str] !== 1)
          return n;
        delete names[n.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash = {};
      for (const item of arr)
        hash[item] = true;
      return hash;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema2) {
      if (typeof schema2 == "boolean")
        return schema2;
      if (Object.keys(schema2).length === 0)
        return true;
      checkUnknownRules(it, schema2);
      return !schemaHasRules(schema2, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema2 = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema2 === "boolean")
        return;
      const rules = self.RULES.keywords;
      for (const key in schema2) {
        if (!rules[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema2, rules) {
      if (typeof schema2 == "boolean")
        return !schema2;
      for (const key in schema2)
        if (rules[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema2, RULES) {
      if (typeof schema2 == "boolean")
        return !schema2;
      for (const key in schema2)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema2, keyword, $data) {
      if (!$data) {
        if (typeof schema2 == "number" || typeof schema2 == "boolean")
          return schema2;
        if (typeof schema2 == "string")
          return (0, codegen_1._)`${schema2}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str2) {
      return unescapeJsonPointer(decodeURIComponent(str2));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str2) {
      return encodeURIComponent(escapeJsonPointer(str2));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str2) {
      if (typeof str2 == "number")
        return `${str2}`;
      return str2.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str2) {
      return str2.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type2;
    (function(Type3) {
      Type3[Type3["Num"] = 0] = "Num";
      Type3[Type3["Str"] = 1] = "Str";
    })(Type2 || (exports.Type = Type2 = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type2.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js
var require_errors = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema: schema2, validateName } = it;
      if (schema2 === false) {
        falseSchemaError(it, false);
      } else if (typeof schema2 == "object" && schema2.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema: schema2 } = it;
      if (schema2 === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema: schema2, self }, type2) {
      const group = self.RULES.types[type2];
      return group && group !== true && shouldUseGroup(schema2, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema2, group) {
      return group.rules.some((rule) => shouldUseRule(schema2, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema2, rule) {
      var _a;
      return schema2[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema2[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema2) {
      const types2 = getJSONTypes(schema2.type);
      const hasNull = types2.includes("null");
      if (hasNull) {
        if (schema2.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types2.length && schema2.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema2.nullable === true)
          types2.push("null");
      }
      return types2;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types2 = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types2.every(rules_1.isJSONType))
        return types2;
      throw new Error("type must be JSONType or JSONType[]: " + types2.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types2) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types2, opts.coerceTypes);
      const checkTypes = types2.length > 0 && !(coerceTo.length === 0 && types2.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types2[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types2, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types2, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types2, coerceTypes) {
      return coerceTypes ? types2.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types2, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types2, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types2 = (0, util_1.toHash)(dataTypes);
      if (types2.array && types2.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types2.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types2.null;
        delete types2.array;
        delete types2.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types2.number)
        delete types2.integer;
      for (const t in types2)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema: schema2 }) => `must be ${schema2}`,
      params: ({ schema: schema2, schemaValue }) => typeof schema2 == "string" ? (0, codegen_1._)`{type: ${schema2}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema: schema2 } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema2, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema2.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema2,
        params: {},
        it
      };
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema: schema2, keyword, it } = cxt;
      if (!Array.isArray(schema2))
        throw new Error("ajv implementation error");
      const alwaysValid = schema2.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema2.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema: schema2, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema2, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema: schema2, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate = !$data && def.compile ? def.compile.call(it.self, schema2, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema2, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema2) : st === "object" ? schema2 && typeof schema2 == "object" && !Array.isArray(schema2) : typeof schema2 == st || allowUndefined && typeof schema2 == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema: schema2, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema2, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema2[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema: schema2, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema2 !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema2 !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema: schema2,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b)
        return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor)
          return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length)
            return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i]))
              return false;
          return true;
        }
        if (a.constructor === RegExp)
          return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf)
          return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString)
          return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length)
          return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i]))
            return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key]))
            return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema2, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema2, "", schema2);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema2, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema2 && typeof schema2 == "object" && !Array.isArray(schema2)) {
        pre(schema2, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema2) {
          var sch = schema2[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema2, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema2, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema2);
          }
        }
        post(schema2, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str2) {
      return str2.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema2, limit = true) {
      if (typeof schema2 == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema2);
      if (!limit)
        return false;
      return countKeys(schema2) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema2) {
      for (const key in schema2) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema2[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema2) {
      let count = 0;
      for (const key in schema2) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema2[key] == "object") {
          (0, util_1.eachItem)(schema2[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema2, baseId) {
      if (typeof schema2 == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema2[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema2, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema: schema2, schemaEnv, opts }, body) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema2, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema2, opts)).code(body));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema: schema2, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema2.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema2, opts) {
      const schId = typeof schema2 == "object" && schema2[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema: schema2, self }) {
      if (typeof schema2 == "boolean")
        return !schema2;
      for (const key in schema2)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema: schema2, gen, opts } = it;
      if (opts.$comment && schema2.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types2 = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types2);
      schemaKeywords(it, types2, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema: schema2, errSchemaPath, opts, self } = it;
      if (schema2.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema2, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema: schema2, opts } = it;
      if (schema2.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema: schema2, errSchemaPath, opts }) {
      const msg = schema2.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types2, typeErrors, errsCount) {
      const { gen, schema: schema2, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema2.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema2, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types2);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema2, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types2.length === 1 && types2[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema: schema2, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema2, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types2) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types2);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types2);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types2) {
      if (!types2.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types2;
        return;
      }
      types2.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types2);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules = it.self.RULES.all;
      for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type: type2 } = rule.definition;
          if (type2.length && !type2.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type2.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append, errorPaths);
      }
      _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments = jsonPointer.split("/");
      for (const segment of segments) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema2;
        if (typeof env.schema == "object")
          schema2 = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema2 === null || schema2 === void 0 ? void 0 : schema2[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema2 === null || schema2 === void 0 ? void 0 : schema2.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate });
        validate.errors = null;
        validate.schema = sch.schema;
        validate.schemaEnv = sch;
        if (sch.$async)
          validate.$async = true;
        if (this.opts.code.source === true) {
          validate.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate.source)
            validate.source.evaluated = (0, codegen_1.stringify)(validate.evaluated);
        }
        sch.validate = validate;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve6.call(this, root, ref);
      if (_sch === void 0) {
        const schema2 = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema2)
          _sch = new SchemaEnv({ schema: schema2, schemaId, root, baseId });
      }
      if (_sch === void 0)
        return;
      return root.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve6(root, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
    }
    function resolveSchema(root, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
      if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema: schema2 } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema2[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema: schema2, schemaId, root, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema: schema2, root }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema2 === "boolean")
          return;
        const partSchema = schema2[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema2 = partSchema;
        const schId = typeof schema2 === "object" && schema2[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema2 != "boolean" && schema2.$ref && !(0, util_1.schemaHasRulesButRef)(schema2, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema2.$ref);
        env = resolveSchema.call(this, root, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema: schema2, schemaId, root, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isPort = RegExp.prototype.test.bind(/^\d*$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u);
    var isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u);
    var isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u);
    var BYTE_HEX = new Array(256);
    {
      const HEX_DIGITS = "0123456789ABCDEF";
      for (let i = 0; i < 256; i++) {
        BYTE_HEX[i] = "%" + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 15];
      }
    }
    function percentEncodeNonAscii(cp) {
      if (cp < 2048) {
        return BYTE_HEX[192 | cp >> 6] + BYTE_HEX[128 | cp & 63];
      }
      if (cp < 65536) {
        return BYTE_HEX[224 | cp >> 12] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
      }
      return BYTE_HEX[240 | cp >> 18] + BYTE_HEX[128 | cp >> 12 & 63] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
    }
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (code === 48) {
          continue;
        }
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/);
    var isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/);
    var isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/);
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function isZoneIdentifier(zone) {
      if (zone.length === 0)
        return false;
      for (let i = 0; i < zone.length; i++) {
        if (isZoneCharacter(zone[i]))
          continue;
        if (zone[i] === "%" && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
          i += 2;
          continue;
        }
        return false;
      }
      return true;
    }
    function compressIPv6ZeroRun(hextets) {
      let bestStart = -1;
      let bestLength = 0;
      let runStart = -1;
      let runLength = 0;
      for (let i = 0; i < hextets.length; i++) {
        if (hextets[i] === "0") {
          if (runStart === -1)
            runStart = i;
          runLength++;
          if (runLength > bestLength) {
            bestLength = runLength;
            bestStart = runStart;
          }
        } else {
          runStart = -1;
          runLength = 0;
        }
      }
      if (bestLength < 2)
        return hextets.join(":");
      const head = hextets.slice(0, bestStart).join(":");
      const tail = hextets.slice(bestStart + bestLength).join(":");
      return head + "::" + tail;
    }
    function normalizeIPv6Address(input) {
      const compression = input.indexOf("::");
      if (compression !== -1 && input.indexOf("::", compression + 1) !== -1)
        return void 0;
      const left = compression === -1 ? input.split(":") : input.slice(0, compression).split(":");
      const right = compression === -1 ? [] : input.slice(compression + 2).split(":");
      if (compression !== -1) {
        if (left.length === 1 && left[0] === "")
          left.length = 0;
        if (right.length === 1 && right[0] === "")
          right.length = 0;
      }
      const parts = left.concat(right);
      let hextetCount = 0;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (part === "")
          return void 0;
        if (part.indexOf(".") !== -1) {
          if (i !== parts.length - 1 || compression !== -1 && right.length === 0 || !isIPv4(part))
            return void 0;
          hextetCount += 2;
          continue;
        }
        if (!isHextet(part))
          return void 0;
        parts[i] = parseInt(part, 16).toString(16);
        hextetCount++;
      }
      if (compression === -1) {
        if (hextetCount !== 8)
          return void 0;
        return compressIPv6ZeroRun(parts);
      }
      if (hextetCount >= 8)
        return void 0;
      const expanded = parts.slice(0, left.length);
      for (let i = hextetCount; i < 8; i++)
        expanded.push("0");
      for (let i = left.length; i < parts.length; i++)
        expanded.push(parts[i]);
      return compressIPv6ZeroRun(expanded);
    }
    function normalizeIPv6(host) {
      const bracketed = host[0] === "[" && host[host.length - 1] === "]";
      const hasBracket = host[0] === "[" || host[host.length - 1] === "]";
      if (hasBracket && !bracketed)
        return { host, isIPV6: false, error: true };
      let input = bracketed ? host.slice(1, -1) : host;
      if (bracketed && isIPvFuture(input)) {
        input = input.toLowerCase();
        return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true };
      }
      if (findToken(input, ":") < 2) {
        return { host, isIPV6: false, error: bracketed };
      }
      let zoneIdentifier = "";
      const zoneSeparator = input.indexOf("%");
      if (zoneSeparator !== -1) {
        const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === "%25" ? 3 : 1;
        zoneIdentifier = input.slice(zoneSeparator + separatorLength);
        if (!isZoneIdentifier(zoneIdentifier))
          return { host, isIPV6: false, error: true };
        input = input.slice(0, zoneSeparator);
      }
      const address = normalizeIPv6Address(input);
      if (address === void 0)
        return { host, isIPV6: false, error: true };
      return {
        host: address + (zoneIdentifier ? "%" + zoneIdentifier : ""),
        escapedHost: address + (zoneIdentifier ? "%25" + zoneIdentifier : ""),
        isIPV6: true
      };
    }
    function findToken(str2, token) {
      let ind = 0;
      for (let i = 0; i < str2.length; i++) {
        if (str2[i] === token)
          ind++;
      }
      return ind;
    }
    function removeDotSegments(path) {
      let input = path;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    function removeDotSegmentsRelative(path) {
      if (path === "" || path[0] === "/") {
        return removeDotSegments(path);
      }
      const segments = path.split("/");
      const last = segments.length - 1;
      const output = [];
      let trailingDirectory = false;
      for (let i = 0; i <= last; i++) {
        const segment = segments[i];
        if (segment === "." || segment === "..") {
          if (segment === "..") {
            if (output.length !== 0 && output[output.length - 1] !== "..") {
              output.pop();
            } else {
              output.push("..");
            }
          }
          trailingDirectory = i === last;
        } else {
          output.push(segment);
        }
      }
      if (trailingDirectory && output[output.length - 1] !== "..") {
        output.push("");
      }
      if (output.length === 0 || output[0] === "" || output[0].includes(":")) {
        output.unshift(".");
      }
      return output.join("/");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function serializePathEncoding(input, pathNoScheme = false) {
      let output = "";
      let firstSegment = pathNoScheme && input[0] !== "/";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (ch === "/") {
          firstSegment = false;
        }
        if (isPathCharacter(ch) && (ch !== ":" || !firstSegment)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeComponent(input, isAllowed) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (isAllowed(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeUserinfo(input) {
      return encodeComponent(input, isUserinfoCharacter);
    }
    function encodeQuery(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function encodeFragment(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function isEscapeSafe(cp) {
      return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp === 42 || cp === 43 || cp === 45 || cp === 46 || cp === 47 || cp === 64 || cp === 95;
    }
    function normalizeQueryFragmentEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isQueryFragmentCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(encodeUserinfo(component.userinfo));
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = component.host;
        if (!isIPv4(host)) {
          let ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
            host = normalizePercentEncoding(host, true);
            ipV6res = normalizeIPv6(host);
          }
          if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        const port = String(component.port);
        if (!isPort(port)) {
          throw new TypeError("URI port is malformed.");
        }
        uriTokens.push(":");
        uriTokens.push(port);
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      serializePathEncoding,
      normalizeQueryFragmentEncoding,
      encodeUserinfo,
      encodeQuery,
      encodeFragment,
      escapePreservingEscapes,
      removeDotSegments,
      removeDotSegmentsRelative,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const queryIndex = wsComponent.resourceName.indexOf("?");
        const path = queryIndex === -1 ? wsComponent.resourceName : wsComponent.resourceName.slice(0, queryIndex);
        wsComponent.path = path && path !== "/" ? path : void 0;
        wsComponent.query = queryIndex === -1 ? void 0 : wsComponent.resourceName.slice(queryIndex + 1);
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches && matches[0] === urnComponent.path) {
        const scheme = options.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options.nid}:${nss}`;
      options.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, removeDotSegmentsRelative, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    var VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u;
    var MALFORMED_SCHEME_ERROR = "URI scheme is malformed.";
    var MALFORMED_HOST_ERROR = "URI host is malformed.";
    var FORBIDDEN_DOMAIN_HOST_CHARACTER = /[\0-\x20"#/:<>?@[\\\]^`{|}\x7F]/u;
    function validateScheme(scheme) {
      const stringScheme = String(scheme);
      if (!VALID_SCHEME.test(stringScheme)) {
        throw new TypeError(MALFORMED_SCHEME_ERROR);
      }
      return stringScheme;
    }
    function normalize(uri, options) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve6(baseURI, relativeURI, options) {
      const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
      const {
        parsed: baseParsed,
        malformedAuthorityOrPort: baseMalformed,
        malformedPercentEncoding: baseMalformedPercentEncoding,
        malformedSchemeSpecific: baseMalformedSchemeSpecific,
        malformedHost: baseMalformedHost,
        malformedScheme: baseMalformedScheme
      } = parseWithStatus(baseURI, schemelessOptions);
      const {
        parsed: relativeParsed,
        malformedAuthorityOrPort: relativeMalformed,
        malformedPercentEncoding: relativeMalformedPercentEncoding,
        malformedSchemeSpecific: relativeMalformedSchemeSpecific,
        malformedHost: relativeMalformedHost,
        malformedScheme: relativeMalformedScheme
      } = parseWithStatus(relativeURI, schemelessOptions);
      if (baseMalformed || relativeMalformed || baseMalformedPercentEncoding || relativeMalformedPercentEncoding || baseMalformedSchemeSpecific || relativeMalformedSchemeSpecific || baseMalformedHost || relativeMalformedHost || baseMalformedScheme || relativeMalformedScheme) {
        throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
      }
      const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
      const resolvedSchemeHandler = getSchemeHandler(options && options.scheme || resolved.scheme);
      const resolvedHost = resolved.host;
      const resolvedHostIsIP = resolvedHost !== void 0 && resolvedHost !== "" && (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6);
      if (hasForbiddenDomainHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP)) {
        throw new Error(MALFORMED_HOST_ERROR);
      }
      canonicalizeHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP);
      const encodedASCIIHost = resolvedHost && resolvedHost.indexOf("%") !== -1 && !/\P{ASCII}/u.test(resolvedHost);
      if (resolved.error && !encodedASCIIHost) {
        throw new Error(resolved.error);
      }
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base, relative4, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse(serialize(base, options), options);
        relative4 = parse(serialize(relative4, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative4.scheme) {
        target.scheme = relative4.scheme;
        target.userinfo = relative4.userinfo;
        target.host = relative4.host;
        target.port = relative4.port;
        target.path = removeDotSegments(relative4.path || "");
        target.query = relative4.query;
      } else {
        if (relative4.userinfo !== void 0 || relative4.host !== void 0 || relative4.port !== void 0) {
          target.userinfo = relative4.userinfo;
          target.host = relative4.host;
          target.port = relative4.port;
          target.path = removeDotSegments(relative4.path || "");
          target.query = relative4.query;
        } else {
          if (!relative4.path) {
            target.path = base.path;
            if (relative4.query !== void 0) {
              target.query = relative4.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative4.path[0] === "/") {
              target.path = removeDotSegments(relative4.path);
            } else {
              const baseHasAuthority = base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0;
              if (baseHasAuthority && !base.path) {
                target.path = "/" + relative4.path;
              } else if (!base.path) {
                target.path = relative4.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative4.path;
              }
              target.path = base.scheme === void 0 && !baseHasAuthority && target.path[0] !== "/" ? removeDotSegmentsRelative(target.path) : removeDotSegments(target.path);
            }
            target.query = relative4.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative4.fragment;
      return target;
    }
    function equal(uriA, uriB, options) {
      const normalizedA = normalizeComparableURI(uriA, options);
      const normalizedB = normalizeComparableURI(uriB, options);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA === normalizedB;
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options = Object.assign({}, opts);
      const uriTokens = [];
      if (component.scheme) {
        component.scheme = validateScheme(component.scheme);
      }
      const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize)
        schemeHandler.serialize(component, options);
      const hasAuthority = component.userinfo !== void 0 || component.host !== void 0 || component.port !== void 0;
      const schemelessReference = (component.scheme === void 0 || options.reference === "suffix") && !hasAuthority;
      const pathNoScheme = !options.skipEscape && schemelessReference;
      if (component.path !== void 0) {
        if (!options.skipEscape) {
          component.path = serializePathEncoding(component.path, pathNoScheme);
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options.reference !== "suffix" && component.scheme) {
        component.scheme = validateScheme(component.scheme);
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = schemelessReference && s[0] !== "/" ? removeDotSegmentsRelative(s) : removeDotSegments(s);
        }
        if (schemelessReference) {
          s = serializePathEncoding(s, true);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", encodeQuery(component.query));
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", encodeFragment(component.fragment));
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
    var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
    function getParseError(parsed, matches) {
      if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function hasMalformedPercentEncoding(component) {
      if (component === void 0)
        return false;
      let percent = component.indexOf("%");
      while (percent !== -1) {
        if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
          return true;
        }
        percent = component.indexOf("%", percent + 3);
      }
      return false;
    }
    function isIPLiteral(host) {
      return host[0] === "[" && host[host.length - 1] === "]";
    }
    function hasMalformedComponentPercentEncoding(matches) {
      const host = matches[4];
      return hasMalformedPercentEncoding(matches[3]) || host !== void 0 && !isIPLiteral(host) && hasMalformedPercentEncoding(host) || hasMalformedPercentEncoding(matches[6]) || hasMalformedPercentEncoding(matches[7]) || hasMalformedPercentEncoding(matches[8]);
    }
    function canonicalizeHost(parsed, options, schemeHandler, isIP) {
      if (hasForbiddenDomainHost(parsed, options, schemeHandler, isIP)) {
        parsed.error = parsed.error || MALFORMED_HOST_ERROR;
        return true;
      }
      if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport) && parsed.host && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
        let url;
        try {
          url = new URL("http://" + parsed.host);
        } catch (e) {
          parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
          return true;
        }
        if (!isHostOnlyURL(url)) {
          parsed.error = parsed.error || MALFORMED_HOST_ERROR;
          return true;
        }
        parsed.host = url.hostname;
      }
      return false;
    }
    function hasForbiddenDomainHost(parsed, options, schemeHandler, isIP) {
      return Boolean(
        parsed.host && isIP === false && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && FORBIDDEN_DOMAIN_HOST_CHARACTER.test(parsed.host)
      );
    }
    function isHostOnlyURL(url) {
      return url.username === "" && url.password === "" && url.port === "" && url.pathname === "/" && url.search === "" && url.hash === "" && url.hostname !== "";
    }
    function parseWithStatus(uri, opts) {
      const options = Object.assign({}, opts);
      const parsed = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let malformedPercentEncoding = false;
      let malformedSchemeSpecific = false;
      let malformedHost = false;
      let malformedIPLiteral = false;
      let malformedScheme = false;
      let isIP = false;
      if (options.reference === "suffix") {
        if (options.scheme) {
          uri = options.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const authorityMatch = uri.match(AUTHORITY_PREFIX);
      if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
        parsed.error = "URI authority must not contain a literal backslash.";
        malformedAuthorityOrPort = true;
      }
      const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
      if (introducerMatch !== null) {
        const region = introducerMatch[1];
        const normalizedRegion = region.replace(/[\t\n\r]/g, "");
        if (normalizedRegion.length >= 2) {
          if (normalizedRegion.slice(0, 2) !== "//") {
            parsed.error = parsed.error || "URI authority must not contain a literal backslash.";
            malformedAuthorityOrPort = true;
          } else if (region.length !== normalizedRegion.length) {
            parsed.error = parsed.error || "URI authority introducer must not contain whitespace.";
            malformedAuthorityOrPort = true;
          }
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed.scheme = matches[1];
        parsed.userinfo = matches[3];
        parsed.host = matches[4];
        parsed.port = parseInt(matches[5], 10);
        parsed.path = matches[6] || "";
        parsed.query = matches[7];
        parsed.fragment = matches[8];
        if (parsed.scheme !== void 0) {
          if (VALID_SCHEME.test(parsed.scheme)) {
            parsed.scheme = parsed.scheme.toLowerCase();
          } else {
            parsed.error = parsed.error || MALFORMED_SCHEME_ERROR;
            malformedScheme = true;
          }
        }
        malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches);
        if (malformedPercentEncoding) {
          parsed.error = parsed.error || "URI contains malformed percent-encoding.";
        }
        if (isNaN(parsed.port)) {
          parsed.port = matches[5];
        }
        const parseError = getParseError(parsed, matches);
        if (parseError !== void 0) {
          parsed.error = parsed.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed.host) {
          const ipv4result = isIPv4(parsed.host);
          if (ipv4result === false) {
            const bracketedIPLiteral = isIPLiteral(parsed.host);
            const hasIPLiteralBracket = parsed.host.indexOf("[") !== -1 || parsed.host.indexOf("]") !== -1;
            const ipv6result = normalizeIPv6(parsed.host);
            isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true;
            malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true);
            parsed.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase();
            if (malformedIPLiteral) {
              parsed.error = parsed.error || MALFORMED_HOST_ERROR;
              malformedAuthorityOrPort = true;
            }
          } else {
            isIP = true;
          }
        }
        if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
          parsed.reference = "same-document";
        } else if (parsed.scheme === void 0) {
          parsed.reference = "relative";
        } else if (parsed.fragment === void 0) {
          parsed.reference = "absolute";
        } else {
          parsed.reference = "uri";
        }
        if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
          parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
        if (!malformedIPLiteral) {
          malformedHost = canonicalizeHost(parsed, options, schemeHandler, isIP);
        }
        if (uri.indexOf("%") !== -1 && parsed.host !== void 0 && !malformedIPLiteral) {
          let host = isIP ? parsed.host : normalizePercentEncoding(parsed.host, true);
          if (!isIP) {
            host = normalizePercentEncoding(host.toLowerCase());
          }
          parsed.host = isIP || options.scheme !== "null" ? reescapeHostDelimiters(host, isIP) : host;
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (parsed.path) {
            parsed.path = normalizePathEncoding(parsed.path);
          }
          if (parsed.query) {
            parsed.query = normalizeQueryFragmentEncoding(parsed.query);
          }
          if (parsed.fragment) {
            parsed.fragment = normalizeQueryFragmentEncoding(parsed.fragment);
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed, options);
          if (schemeHandler === SCHEMES.urn && parsed.nid === void 0) {
            malformedSchemeSpecific = true;
          }
        }
      } else {
        parsed.error = parsed.error || "URI can not be parsed.";
      }
      return { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme };
    }
    function parse(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed, opts),
        malformedAuthorityOrPort,
        malformedPercentEncoding,
        malformedSchemeSpecific,
        malformedHost,
        malformedScheme
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri !== "string" && typeof uri !== "object") {
        return void 0;
      }
      let value;
      try {
        value = typeof uri === "string" ? uri : serialize(uri, opts);
      } catch {
        return void 0;
      }
      const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts);
      return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? void 0 : normalized;
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve: resolve6,
      resolveComponent,
      equal,
      serialize,
      parse
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str2, flags) => new RegExp(str2, flags);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = /* @__PURE__ */ Object.create(null);
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema2, _meta) {
        const sch = this._addSchema(schema2, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema2, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema2, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema2, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema2)) {
          for (const sch of schema2)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema2 === "object") {
          const { schemaId } = this.opts;
          id = schema2[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema2, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema2, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema2, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema2, throwOrLogError) {
        if (typeof schema2 == "boolean")
          return true;
        let $schema;
        $schema = schema2.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema2);
        if (!valid && throwOrLogError) {
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments)
            keywords = keywords[seg];
          for (const key in rules) {
            const rule = rules[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema2 = keywords[key];
            if ($data && schema2)
              keywords[key] = schemaOrData(schema2);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema2, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema2 == "object") {
          id = schema2[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema2 != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema2);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema2, baseId);
        sch = new compile_1.SchemaEnv({ schema: schema2, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema2, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv.ValidationError = validation_error_1.default;
    Ajv.MissingRefError = ref_error_1.default;
    exports.default = Ajv;
    function checkOptions(checkOpts, options, msg, log = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
          this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
          this.addFormat(name, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema2) {
      return { anyOf: [schema2, $dataRef] };
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source) {
        const errs = (0, codegen_1._)`${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core2 = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core2;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str2) {
      const len = str2.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str2.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str2.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var util_1 = require_util();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema: schema2, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
          const { regExp } = it.opts.code;
          const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
          const valid = gen.let("valid");
          gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
          cxt.fail$data((0, codegen_1._)`!${valid}`);
        } else {
          const regExp = (0, code_1.usePattern)(cxt, schema2);
          cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema: schema2, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema2.length === 0)
          return;
        const useLoop = schema2.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema2) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema2) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema2, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema: schema2, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema2)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema: schema2 } = cxt;
        if ($data || schema2 && typeof schema2 == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema2} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema: schema2, schemaCode, it } = cxt;
        if (!$data && schema2.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema2.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema2))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema2.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema2[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema: schema2, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema2 === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema2 == "object" && !(0, util_1.alwaysValidSchema)(it, schema2)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema: schema2, it } = cxt;
        if (Array.isArray(schema2))
          return validateTuple(cxt, "additionalItems", schema2);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema2))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema: schema2, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema2))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema: schema2, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema2)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema: schema2 }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema2) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema2[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema2[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema: schema2, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema2))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema: schema2, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema2))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema2 === false) {
            deleteAdditional(key);
            return;
          }
          if (schema2 === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema2 == "object" && !(0, util_1.alwaysValidSchema)(it, schema2)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema: schema2, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema2);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema2[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema2[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema: schema2, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema2);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema2[p]));
        if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema: schema2, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema2)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema: schema2, parentSchema, it } = cxt;
        if (!Array.isArray(schema2))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema2;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema: schema2, it } = cxt;
        if (!Array.isArray(schema2))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema2.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
      params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema2 = it.schema[keyword];
      return schema2 !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema2);
    }
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js
var require_dynamicAnchor = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicAnchor = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicAnchor",
      schemaType: "string",
      code: (cxt) => dynamicAnchor(cxt, cxt.schema)
    };
    function dynamicAnchor(cxt, anchor) {
      const { gen, it } = cxt;
      it.schemaEnv.root.dynamicAnchors[anchor] = true;
      const v = (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`;
      const validate = it.errSchemaPath === "#" ? it.validateName : _getValidate(cxt);
      gen.if((0, codegen_1._)`!${v}`, () => gen.assign(v, validate));
    }
    exports.dynamicAnchor = dynamicAnchor;
    function _getValidate(cxt) {
      const { schemaEnv, schema: schema2, self } = cxt.it;
      const { root, baseId, localRefs, meta } = schemaEnv.root;
      const { schemaId } = self.opts;
      const sch = new compile_1.SchemaEnv({ schema: schema2, schemaId, root, baseId, localRefs, meta });
      compile_1.compileSchema.call(self, sch);
      return (0, ref_1.getValidate)(cxt, sch);
    }
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js
var require_dynamicRef = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicRef = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicRef",
      schemaType: "string",
      code: (cxt) => dynamicRef(cxt, cxt.schema)
    };
    function dynamicRef(cxt, ref) {
      const { gen, keyword, it } = cxt;
      if (ref[0] !== "#")
        throw new Error(`"${keyword}" only supports hash fragment reference`);
      const anchor = ref.slice(1);
      if (it.allErrors) {
        _dynamicRef();
      } else {
        const valid = gen.let("valid", false);
        _dynamicRef(valid);
        cxt.ok(valid);
      }
      function _dynamicRef(valid) {
        if (it.schemaEnv.root.dynamicAnchors[anchor]) {
          const v = gen.let("_v", (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`);
          gen.if(v, _callRef(v, valid), _callRef(it.validateName, valid));
        } else {
          _callRef(it.validateName, valid)();
        }
      }
      function _callRef(validate, valid) {
        return valid ? () => gen.block(() => {
          (0, ref_1.callRef)(cxt, validate);
          gen.let(valid, true);
        }) : () => (0, ref_1.callRef)(cxt, validate);
      }
    }
    exports.dynamicRef = dynamicRef;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js
var require_recursiveAnchor = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var util_1 = require_util();
    var def = {
      keyword: "$recursiveAnchor",
      schemaType: "boolean",
      code(cxt) {
        if (cxt.schema)
          (0, dynamicAnchor_1.dynamicAnchor)(cxt, "");
        else
          (0, util_1.checkStrictMode)(cxt.it, "$recursiveAnchor: false is ignored");
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js
var require_recursiveRef = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicRef_1 = require_dynamicRef();
    var def = {
      keyword: "$recursiveRef",
      schemaType: "string",
      code: (cxt) => (0, dynamicRef_1.dynamicRef)(cxt, cxt.schema)
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/index.js
var require_dynamic = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/dynamic/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var dynamicRef_1 = require_dynamicRef();
    var recursiveAnchor_1 = require_recursiveAnchor();
    var recursiveRef_1 = require_recursiveRef();
    var dynamic = [dynamicAnchor_1.default, dynamicRef_1.default, recursiveAnchor_1.default, recursiveRef_1.default];
    exports.default = dynamic;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/dependentRequired.js
var require_dependentRequired = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/dependentRequired.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentRequired",
      type: "object",
      schemaType: "object",
      error: dependencies_1.error,
      code: (cxt) => (0, dependencies_1.validatePropertyDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js
var require_dependentSchemas = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentSchemas",
      type: "object",
      schemaType: "object",
      code: (cxt) => (0, dependencies_1.validateSchemaDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitContains.js
var require_limitContains = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitContains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["maxContains", "minContains"],
      type: "array",
      schemaType: "number",
      code({ keyword, parentSchema, it }) {
        if (parentSchema.contains === void 0) {
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "contains" is ignored`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/next.js
var require_next = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/next.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependentRequired_1 = require_dependentRequired();
    var dependentSchemas_1 = require_dependentSchemas();
    var limitContains_1 = require_limitContains();
    var next = [dependentRequired_1.default, dependentSchemas_1.default, limitContains_1.default];
    exports.default = next;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js
var require_unevaluatedProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var error = {
      message: "must NOT have unevaluated properties",
      params: ({ params }) => (0, codegen_1._)`{unevaluatedProperty: ${params.unevaluatedProperty}}`
    };
    var def = {
      keyword: "unevaluatedProperties",
      type: "object",
      schemaType: ["boolean", "object"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema: schema2, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, props } = it;
        if (props instanceof codegen_1.Name) {
          gen.if((0, codegen_1._)`${props} !== true`, () => gen.forIn("key", data, (key) => gen.if(unevaluatedDynamic(props, key), () => unevaluatedPropCode(key))));
        } else if (props !== true) {
          gen.forIn("key", data, (key) => props === void 0 ? unevaluatedPropCode(key) : gen.if(unevaluatedStatic(props, key), () => unevaluatedPropCode(key)));
        }
        it.props = true;
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function unevaluatedPropCode(key) {
          if (schema2 === false) {
            cxt.setParams({ unevaluatedProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (!(0, util_1.alwaysValidSchema)(it, schema2)) {
            const valid = gen.name("valid");
            cxt.subschema({
              keyword: "unevaluatedProperties",
              dataProp: key,
              dataPropType: util_1.Type.Str
            }, valid);
            if (!allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          }
        }
        function unevaluatedDynamic(evaluatedProps, key) {
          return (0, codegen_1._)`!${evaluatedProps} || !${evaluatedProps}[${key}]`;
        }
        function unevaluatedStatic(evaluatedProps, key) {
          const ps = [];
          for (const p in evaluatedProps) {
            if (evaluatedProps[p] === true)
              ps.push((0, codegen_1._)`${key} !== ${p}`);
          }
          return (0, codegen_1.and)(...ps);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js
var require_unevaluatedItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "unevaluatedItems",
      type: "array",
      schemaType: ["boolean", "object"],
      error,
      code(cxt) {
        const { gen, schema: schema2, data, it } = cxt;
        const items = it.items || 0;
        if (items === true)
          return;
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        if (schema2 === false) {
          cxt.setParams({ len: items });
          cxt.fail((0, codegen_1._)`${len} > ${items}`);
        } else if (typeof schema2 == "object" && !(0, util_1.alwaysValidSchema)(it, schema2)) {
          const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items}`);
          gen.if((0, codegen_1.not)(valid), () => validateItems(valid, items));
          cxt.ok(valid);
        }
        it.items = true;
        function validateItems(valid, from) {
          gen.forRange("i", from, len, (i) => {
            cxt.subschema({ keyword: "unevaluatedItems", dataProp: i, dataPropType: util_1.Type.Num }, valid);
            if (!it.allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/index.js
var require_unevaluated = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/unevaluated/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var unevaluatedProperties_1 = require_unevaluatedProperties();
    var unevaluatedItems_1 = require_unevaluatedItems();
    var unevaluated = [unevaluatedProperties_1.default, unevaluatedItems_1.default];
    exports.default = unevaluated;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema: schema2, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema2];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema2}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema2)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema2, ref: fmtDef, code });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft2020.js
var require_draft2020 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var dynamic_1 = require_dynamic();
    var next_1 = require_next();
    var unevaluated_1 = require_unevaluated();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft2020Vocabularies = [
      dynamic_1.default,
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(true),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary,
      next_1.default,
      unevaluated_1.default
    ];
    exports.default = draft2020Vocabularies;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema: schema2, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema2.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema2.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required }) {
            return Array.isArray(required) && required.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/schema.json
var require_schema = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/schema.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/schema",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true,
        "https://json-schema.org/draft/2020-12/vocab/applicator": true,
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true,
        "https://json-schema.org/draft/2020-12/vocab/validation": true,
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true,
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true,
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Core and Validation specifications meta-schema",
      allOf: [
        { $ref: "meta/core" },
        { $ref: "meta/applicator" },
        { $ref: "meta/unevaluated" },
        { $ref: "meta/validation" },
        { $ref: "meta/meta-data" },
        { $ref: "meta/format-annotation" },
        { $ref: "meta/content" }
      ],
      type: ["object", "boolean"],
      $comment: "This meta-schema also defines keywords that have appeared in previous drafts in order to prevent incompatible extensions as they remain in common use.",
      properties: {
        definitions: {
          $comment: '"definitions" has been replaced by "$defs".',
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          deprecated: true,
          default: {}
        },
        dependencies: {
          $comment: '"dependencies" has been split and replaced by "dependentSchemas" and "dependentRequired" in order to serve their differing semantics.',
          type: "object",
          additionalProperties: {
            anyOf: [{ $dynamicRef: "#meta" }, { $ref: "meta/validation#/$defs/stringArray" }]
          },
          deprecated: true,
          default: {}
        },
        $recursiveAnchor: {
          $comment: '"$recursiveAnchor" has been replaced by "$dynamicAnchor".',
          $ref: "meta/core#/$defs/anchorString",
          deprecated: true
        },
        $recursiveRef: {
          $comment: '"$recursiveRef" has been replaced by "$dynamicRef".',
          $ref: "meta/core#/$defs/uriReferenceString",
          deprecated: true
        }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json
var require_applicator2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/applicator",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/applicator": true
      },
      $dynamicAnchor: "meta",
      title: "Applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        prefixItems: { $ref: "#/$defs/schemaArray" },
        items: { $dynamicRef: "#meta" },
        contains: { $dynamicRef: "#meta" },
        additionalProperties: { $dynamicRef: "#meta" },
        properties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependentSchemas: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        propertyNames: { $dynamicRef: "#meta" },
        if: { $dynamicRef: "#meta" },
        then: { $dynamicRef: "#meta" },
        else: { $dynamicRef: "#meta" },
        allOf: { $ref: "#/$defs/schemaArray" },
        anyOf: { $ref: "#/$defs/schemaArray" },
        oneOf: { $ref: "#/$defs/schemaArray" },
        not: { $dynamicRef: "#meta" }
      },
      $defs: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $dynamicRef: "#meta" }
        }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json
var require_unevaluated2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/unevaluated",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true
      },
      $dynamicAnchor: "meta",
      title: "Unevaluated applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        unevaluatedItems: { $dynamicRef: "#meta" },
        unevaluatedProperties: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json
var require_content = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/content",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Content vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        contentEncoding: { type: "string" },
        contentMediaType: { type: "string" },
        contentSchema: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json
var require_core3 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/core",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true
      },
      $dynamicAnchor: "meta",
      title: "Core vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        $id: {
          $ref: "#/$defs/uriReferenceString",
          $comment: "Non-empty fragments not allowed.",
          pattern: "^[^#]*#?$"
        },
        $schema: { $ref: "#/$defs/uriString" },
        $ref: { $ref: "#/$defs/uriReferenceString" },
        $anchor: { $ref: "#/$defs/anchorString" },
        $dynamicRef: { $ref: "#/$defs/uriReferenceString" },
        $dynamicAnchor: { $ref: "#/$defs/anchorString" },
        $vocabulary: {
          type: "object",
          propertyNames: { $ref: "#/$defs/uriString" },
          additionalProperties: {
            type: "boolean"
          }
        },
        $comment: {
          type: "string"
        },
        $defs: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" }
        }
      },
      $defs: {
        anchorString: {
          type: "string",
          pattern: "^[A-Za-z_][-A-Za-z0-9._]*$"
        },
        uriString: {
          type: "string",
          format: "uri"
        },
        uriReferenceString: {
          type: "string",
          format: "uri-reference"
        }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json
var require_format_annotation = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/format-annotation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true
      },
      $dynamicAnchor: "meta",
      title: "Format vocabulary meta-schema for annotation results",
      type: ["object", "boolean"],
      properties: {
        format: { type: "string" }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json
var require_meta_data = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/meta-data",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true
      },
      $dynamicAnchor: "meta",
      title: "Meta-data vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        deprecated: {
          type: "boolean",
          default: false
        },
        readOnly: {
          type: "boolean",
          default: false
        },
        writeOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json
var require_validation2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/validation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/validation": true
      },
      $dynamicAnchor: "meta",
      title: "Validation vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        type: {
          anyOf: [
            { $ref: "#/$defs/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/$defs/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        const: true,
        enum: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/$defs/nonNegativeInteger" },
        minLength: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        maxItems: { $ref: "#/$defs/nonNegativeInteger" },
        minItems: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        maxContains: { $ref: "#/$defs/nonNegativeInteger" },
        minContains: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 1
        },
        maxProperties: { $ref: "#/$defs/nonNegativeInteger" },
        minProperties: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        required: { $ref: "#/$defs/stringArray" },
        dependentRequired: {
          type: "object",
          additionalProperties: {
            $ref: "#/$defs/stringArray"
          }
        }
      },
      $defs: {
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 0
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      }
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/index.js
var require_json_schema_2020_12 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-2020-12/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var metaSchema = require_schema();
    var applicator = require_applicator2();
    var unevaluated = require_unevaluated2();
    var content = require_content();
    var core2 = require_core3();
    var format = require_format_annotation();
    var metadata = require_meta_data();
    var validation = require_validation2();
    var META_SUPPORT_DATA = ["/properties"];
    function addMetaSchema2020($data) {
      ;
      [
        metaSchema,
        applicator,
        unevaluated,
        content,
        core2,
        with$data(this, format),
        metadata,
        with$data(this, validation)
      ].forEach((sch) => this.addMetaSchema(sch, void 0, false));
      return this;
      function with$data(ajv, sch) {
        return $data ? ajv.$dataMetaSchema(sch, META_SUPPORT_DATA) : sch;
      }
    }
    exports.default = addMetaSchema2020;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/2020.js
var require__ = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/2020.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv2020 = void 0;
    var core_1 = require_core();
    var draft2020_1 = require_draft2020();
    var discriminator_1 = require_discriminator();
    var json_schema_2020_12_1 = require_json_schema_2020_12();
    var META_SCHEMA_ID = "https://json-schema.org/draft/2020-12/schema";
    var Ajv20202 = class extends core_1.default {
      constructor(opts = {}) {
        super({
          ...opts,
          dynamicRef: true,
          next: true,
          unevaluated: true
        });
      }
      _addVocabularies() {
        super._addVocabularies();
        draft2020_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        const { $data, meta } = this.opts;
        if (!meta)
          return;
        json_schema_2020_12_1.default.call(this, $data);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv2020 = Ajv20202;
    module.exports = exports = Ajv20202;
    module.exports.Ajv2020 = Ajv20202;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv20202;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str2) {
      const matches = DATE.exec(str2);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str2) {
        const matches = TIME.exec(str2);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str2) {
        const dateTime = str2.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str2) {
      return NOT_URI_FRAGMENT.test(str2) && URI.test(str2);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str2) {
      BYTE.lastIndex = 0;
      return BYTE.test(str2);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str2) {
      if (Z_ANCHOR.test(str2))
        return false;
      try {
        new RegExp(str2);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv;
    module.exports = exports = Ajv;
    module.exports.Ajv = Ajv;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/limit.js
var require_limit = __commonJS({
  "node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/limit.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatLimitDefinition = void 0;
    var ajv_1 = require_ajv();
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      formatMaximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      formatMinimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      formatExclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      formatExclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`should be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    exports.formatLimitDefinition = {
      keyword: Object.keys(KWDs),
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, keyword, it } = cxt;
        const { opts, self } = it;
        if (!opts.validateFormats)
          return;
        const fCxt = new ajv_1.KeywordCxt(it, self.RULES.all.format.definition, "format");
        if (fCxt.$data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fmt = gen.const("fmt", (0, codegen_1._)`${fmts}[${fCxt.schemaCode}]`);
          cxt.fail$data((0, codegen_1.or)((0, codegen_1._)`typeof ${fmt} != "object"`, (0, codegen_1._)`${fmt} instanceof RegExp`, (0, codegen_1._)`typeof ${fmt}.compare != "function"`, compareCode(fmt)));
        }
        function validateFormat() {
          const format = fCxt.schema;
          const fmtDef = self.formats[format];
          if (!fmtDef || fmtDef === true)
            return;
          if (typeof fmtDef != "object" || fmtDef instanceof RegExp || typeof fmtDef.compare != "function") {
            throw new Error(`"${keyword}": format "${format}" does not define "compare" function`);
          }
          const fmt = gen.scopeValue("formats", {
            key: format,
            ref: fmtDef,
            code: opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(format)}` : void 0
          });
          cxt.fail$data(compareCode(fmt));
        }
        function compareCode(fmt) {
          return (0, codegen_1._)`${fmt}.compare(${data}, ${schemaCode}) ${KWDs[keyword].fail} 0`;
        }
      },
      dependencies: ["format"]
    };
    var formatLimitPlugin = (ajv) => {
      ajv.addKeyword(exports.formatLimitDefinition);
      return ajv;
    };
    exports.default = formatLimitPlugin;
  }
});

// node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/index.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var formats_1 = require_formats();
    var limit_1 = require_limit();
    var codegen_1 = require_codegen();
    var fullName = new codegen_1.Name("fullFormats");
    var fastName = new codegen_1.Name("fastFormats");
    var formatsPlugin = (ajv, opts = { keywords: true }) => {
      if (Array.isArray(opts)) {
        addFormats2(ajv, opts, formats_1.fullFormats, fullName);
        return ajv;
      }
      const [formats, exportName] = opts.mode === "fast" ? [formats_1.fastFormats, fastName] : [formats_1.fullFormats, fullName];
      const list = opts.formats || formats_1.formatNames;
      addFormats2(ajv, list, formats, exportName);
      if (opts.keywords)
        (0, limit_1.default)(ajv);
      return ajv;
    };
    formatsPlugin.get = (name, mode = "full") => {
      const formats = mode === "fast" ? formats_1.fastFormats : formats_1.fullFormats;
      const f = formats[name];
      if (!f)
        throw new Error(`Unknown format "${name}"`);
      return f;
    };
    function addFormats2(ajv, list, fs, exportName) {
      var _a;
      var _b;
      (_a = (_b = ajv.opts.code).formats) !== null && _a !== void 0 ? _a : _b.formats = (0, codegen_1._)`require("ajv-formats/dist/formats").${exportName}`;
      for (const f of list)
        ajv.addFormat(f, fs[f]);
    }
    module.exports = exports = formatsPlugin;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = formatsPlugin;
  }
});

// packages/cli/src/index.ts
import { spawn } from "node:child_process";
import { randomBytes as randomBytes2 } from "node:crypto";
import { existsSync as existsSync5, mkdirSync as mkdirSync3, readdirSync as readdirSync5, readFileSync as readFileSync8, statSync as statSync5, writeFileSync as writeFileSync4 } from "node:fs";
import { dirname as dirname4, join as join9, relative as relative3, resolve as resolve5 } from "node:path";

// packages/core/src/index.ts
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// packages/core/src/version.ts
var COVENANT_VERSION = "0.4.0";

// node_modules/.pnpm/js-yaml@4.3.2/node_modules/js-yaml/dist/js-yaml.mjs
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
var jsYaml = {};
var loader = {};
var common = {};
var hasRequiredCommon;
function requireCommon() {
  if (hasRequiredCommon)
    return common;
  hasRequiredCommon = 1;
  function isNothing(subject) {
    return typeof subject === "undefined" || subject === null;
  }
  function isObject(subject) {
    return typeof subject === "object" && subject !== null;
  }
  function toArray(sequence) {
    if (Array.isArray(sequence))
      return sequence;
    else if (isNothing(sequence))
      return [];
    return [sequence];
  }
  function extend(target, source) {
    if (source) {
      const sourceKeys = Object.keys(source);
      for (let index = 0, length = sourceKeys.length; index < length; index += 1) {
        const key = sourceKeys[index];
        target[key] = source[key];
      }
    }
    return target;
  }
  function repeat(string, count) {
    let result = "";
    for (let cycle = 0; cycle < count; cycle += 1) {
      result += string;
    }
    return result;
  }
  function isNegativeZero(number) {
    return number === 0 && Number.NEGATIVE_INFINITY === 1 / number;
  }
  common.isNothing = isNothing;
  common.isObject = isObject;
  common.toArray = toArray;
  common.repeat = repeat;
  common.isNegativeZero = isNegativeZero;
  common.extend = extend;
  return common;
}
var exception;
var hasRequiredException;
function requireException() {
  if (hasRequiredException)
    return exception;
  hasRequiredException = 1;
  function formatError(exception2, compact) {
    let where = "";
    const message = exception2.reason || "(unknown reason)";
    if (!exception2.mark)
      return message;
    if (exception2.mark.name) {
      where += 'in "' + exception2.mark.name + '" ';
    }
    where += "(" + (exception2.mark.line + 1) + ":" + (exception2.mark.column + 1) + ")";
    if (!compact && exception2.mark.snippet) {
      where += "\n\n" + exception2.mark.snippet;
    }
    return message + " " + where;
  }
  function YAMLException2(reason, mark) {
    Error.call(this);
    this.name = "YAMLException";
    this.reason = reason;
    this.mark = mark;
    this.message = formatError(this, false);
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    } else {
      this.stack = new Error().stack || "";
    }
  }
  YAMLException2.prototype = Object.create(Error.prototype);
  YAMLException2.prototype.constructor = YAMLException2;
  YAMLException2.prototype.toString = function toString(compact) {
    return this.name + ": " + formatError(this, compact);
  };
  exception = YAMLException2;
  return exception;
}
var snippet;
var hasRequiredSnippet;
function requireSnippet() {
  if (hasRequiredSnippet)
    return snippet;
  hasRequiredSnippet = 1;
  const common2 = requireCommon();
  function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
    let head = "";
    let tail = "";
    const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
    if (position - lineStart > maxHalfLength) {
      head = " ... ";
      lineStart = position - maxHalfLength + head.length;
    }
    if (lineEnd - position > maxHalfLength) {
      tail = " ...";
      lineEnd = position + maxHalfLength - tail.length;
    }
    return {
      str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
      pos: position - lineStart + head.length
      // relative position
    };
  }
  function padStart(string, max) {
    return common2.repeat(" ", max - string.length) + string;
  }
  function makeSnippet(mark, options) {
    options = Object.create(options || null);
    if (!mark.buffer)
      return null;
    if (!options.maxLength)
      options.maxLength = 79;
    if (typeof options.indent !== "number")
      options.indent = 1;
    if (typeof options.linesBefore !== "number")
      options.linesBefore = 3;
    if (typeof options.linesAfter !== "number")
      options.linesAfter = 2;
    const re = /\r?\n|\r|\0/g;
    const lineStarts = [0];
    const lineEnds = [];
    let match;
    let foundLineNo = -1;
    while (match = re.exec(mark.buffer)) {
      lineEnds.push(match.index);
      lineStarts.push(match.index + match[0].length);
      if (mark.position <= match.index && foundLineNo < 0) {
        foundLineNo = lineStarts.length - 2;
      }
    }
    if (foundLineNo < 0)
      foundLineNo = lineStarts.length - 1;
    let result = "";
    const lineNoLength = Math.min(mark.line + options.linesAfter, lineEnds.length).toString().length;
    const maxLineLength = options.maxLength - (options.indent + lineNoLength + 3);
    for (let i = 1; i <= options.linesBefore; i++) {
      if (foundLineNo - i < 0)
        break;
      const line2 = getLine(
        mark.buffer,
        lineStarts[foundLineNo - i],
        lineEnds[foundLineNo - i],
        mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]),
        maxLineLength
      );
      result = common2.repeat(" ", options.indent) + padStart((mark.line - i + 1).toString(), lineNoLength) + " | " + line2.str + "\n" + result;
    }
    const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
    result += common2.repeat(" ", options.indent) + padStart((mark.line + 1).toString(), lineNoLength) + " | " + line.str + "\n";
    result += common2.repeat("-", options.indent + lineNoLength + 3 + line.pos) + "^\n";
    for (let i = 1; i <= options.linesAfter; i++) {
      if (foundLineNo + i >= lineEnds.length)
        break;
      const line2 = getLine(
        mark.buffer,
        lineStarts[foundLineNo + i],
        lineEnds[foundLineNo + i],
        mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]),
        maxLineLength
      );
      result += common2.repeat(" ", options.indent) + padStart((mark.line + i + 1).toString(), lineNoLength) + " | " + line2.str + "\n";
    }
    return result.replace(/\n$/, "");
  }
  snippet = makeSnippet;
  return snippet;
}
var type;
var hasRequiredType;
function requireType() {
  if (hasRequiredType)
    return type;
  hasRequiredType = 1;
  const YAMLException2 = requireException();
  const TYPE_CONSTRUCTOR_OPTIONS = [
    "kind",
    "multi",
    "resolve",
    "construct",
    "instanceOf",
    "predicate",
    "represent",
    "representName",
    "defaultStyle",
    "styleAliases"
  ];
  const YAML_NODE_KINDS = [
    "scalar",
    "sequence",
    "mapping"
  ];
  function compileStyleAliases(map2) {
    const result = {};
    if (map2 !== null) {
      Object.keys(map2).forEach(function(style) {
        map2[style].forEach(function(alias) {
          result[String(alias)] = style;
        });
      });
    }
    return result;
  }
  function Type2(tag, options) {
    options = options || {};
    Object.keys(options).forEach(function(name) {
      if (TYPE_CONSTRUCTOR_OPTIONS.indexOf(name) === -1) {
        throw new YAMLException2('Unknown option "' + name + '" is met in definition of "' + tag + '" YAML type.');
      }
    });
    this.options = options;
    this.tag = tag;
    this.kind = options["kind"] || null;
    this.resolve = options["resolve"] || function() {
      return true;
    };
    this.construct = options["construct"] || function(data) {
      return data;
    };
    this.instanceOf = options["instanceOf"] || null;
    this.predicate = options["predicate"] || null;
    this.represent = options["represent"] || null;
    this.representName = options["representName"] || null;
    this.defaultStyle = options["defaultStyle"] || null;
    this.multi = options["multi"] || false;
    this.styleAliases = compileStyleAliases(options["styleAliases"] || null);
    if (YAML_NODE_KINDS.indexOf(this.kind) === -1) {
      throw new YAMLException2('Unknown kind "' + this.kind + '" is specified for "' + tag + '" YAML type.');
    }
  }
  type = Type2;
  return type;
}
var schema;
var hasRequiredSchema;
function requireSchema() {
  if (hasRequiredSchema)
    return schema;
  hasRequiredSchema = 1;
  const YAMLException2 = requireException();
  const Type2 = requireType();
  function compileList(schema2, name) {
    const result = [];
    schema2[name].forEach(function(currentType) {
      let newIndex = result.length;
      result.forEach(function(previousType, previousIndex) {
        if (previousType.tag === currentType.tag && previousType.kind === currentType.kind && previousType.multi === currentType.multi) {
          newIndex = previousIndex;
        }
      });
      result[newIndex] = currentType;
    });
    return result;
  }
  function compileMap() {
    const result = {
      scalar: {},
      sequence: {},
      mapping: {},
      fallback: {},
      multi: {
        scalar: [],
        sequence: [],
        mapping: [],
        fallback: []
      }
    };
    function collectType(type2) {
      if (type2.multi) {
        result.multi[type2.kind].push(type2);
        result.multi["fallback"].push(type2);
      } else {
        result[type2.kind][type2.tag] = result["fallback"][type2.tag] = type2;
      }
    }
    for (let index = 0, length = arguments.length; index < length; index += 1) {
      arguments[index].forEach(collectType);
    }
    return result;
  }
  function Schema2(definition) {
    return this.extend(definition);
  }
  Schema2.prototype.extend = function extend(definition) {
    let implicit = [];
    let explicit = [];
    if (definition instanceof Type2) {
      explicit.push(definition);
    } else if (Array.isArray(definition)) {
      explicit = explicit.concat(definition);
    } else if (definition && (Array.isArray(definition.implicit) || Array.isArray(definition.explicit))) {
      if (definition.implicit)
        implicit = implicit.concat(definition.implicit);
      if (definition.explicit)
        explicit = explicit.concat(definition.explicit);
    } else {
      throw new YAMLException2("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    }
    implicit.forEach(function(type2) {
      if (!(type2 instanceof Type2)) {
        throw new YAMLException2("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      }
      if (type2.loadKind && type2.loadKind !== "scalar") {
        throw new YAMLException2("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
      }
      if (type2.multi) {
        throw new YAMLException2("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
      }
    });
    explicit.forEach(function(type2) {
      if (!(type2 instanceof Type2)) {
        throw new YAMLException2("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      }
    });
    const result = Object.create(Schema2.prototype);
    result.implicit = (this.implicit || []).concat(implicit);
    result.explicit = (this.explicit || []).concat(explicit);
    result.compiledImplicit = compileList(result, "implicit");
    result.compiledExplicit = compileList(result, "explicit");
    result.compiledTypeMap = compileMap(result.compiledImplicit, result.compiledExplicit);
    return result;
  };
  schema = Schema2;
  return schema;
}
var str;
var hasRequiredStr;
function requireStr() {
  if (hasRequiredStr)
    return str;
  hasRequiredStr = 1;
  const Type2 = requireType();
  str = new Type2("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(data) {
      return data !== null ? data : "";
    }
  });
  return str;
}
var seq;
var hasRequiredSeq;
function requireSeq() {
  if (hasRequiredSeq)
    return seq;
  hasRequiredSeq = 1;
  const Type2 = requireType();
  seq = new Type2("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(data) {
      return data !== null ? data : [];
    }
  });
  return seq;
}
var map;
var hasRequiredMap;
function requireMap() {
  if (hasRequiredMap)
    return map;
  hasRequiredMap = 1;
  const Type2 = requireType();
  map = new Type2("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(data) {
      return data !== null ? data : {};
    }
  });
  return map;
}
var failsafe;
var hasRequiredFailsafe;
function requireFailsafe() {
  if (hasRequiredFailsafe)
    return failsafe;
  hasRequiredFailsafe = 1;
  const Schema2 = requireSchema();
  failsafe = new Schema2({
    explicit: [
      requireStr(),
      requireSeq(),
      requireMap()
    ]
  });
  return failsafe;
}
var _null;
var hasRequired_null;
function require_null() {
  if (hasRequired_null)
    return _null;
  hasRequired_null = 1;
  const Type2 = requireType();
  function resolveYamlNull(data) {
    if (data === null)
      return true;
    const max = data.length;
    return max === 1 && data === "~" || max === 4 && (data === "null" || data === "Null" || data === "NULL");
  }
  function constructYamlNull() {
    return null;
  }
  function isNull(object) {
    return object === null;
  }
  _null = new Type2("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: resolveYamlNull,
    construct: constructYamlNull,
    predicate: isNull,
    represent: {
      canonical: function() {
        return "~";
      },
      lowercase: function() {
        return "null";
      },
      uppercase: function() {
        return "NULL";
      },
      camelcase: function() {
        return "Null";
      },
      empty: function() {
        return "";
      }
    },
    defaultStyle: "lowercase"
  });
  return _null;
}
var bool;
var hasRequiredBool;
function requireBool() {
  if (hasRequiredBool)
    return bool;
  hasRequiredBool = 1;
  const Type2 = requireType();
  function resolveYamlBoolean(data) {
    if (data === null)
      return false;
    const max = data.length;
    return max === 4 && (data === "true" || data === "True" || data === "TRUE") || max === 5 && (data === "false" || data === "False" || data === "FALSE");
  }
  function constructYamlBoolean(data) {
    return data === "true" || data === "True" || data === "TRUE";
  }
  function isBoolean(object) {
    return Object.prototype.toString.call(object) === "[object Boolean]";
  }
  bool = new Type2("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: resolveYamlBoolean,
    construct: constructYamlBoolean,
    predicate: isBoolean,
    represent: {
      lowercase: function(object) {
        return object ? "true" : "false";
      },
      uppercase: function(object) {
        return object ? "TRUE" : "FALSE";
      },
      camelcase: function(object) {
        return object ? "True" : "False";
      }
    },
    defaultStyle: "lowercase"
  });
  return bool;
}
var int;
var hasRequiredInt;
function requireInt() {
  if (hasRequiredInt)
    return int;
  hasRequiredInt = 1;
  const common2 = requireCommon();
  const Type2 = requireType();
  function isHexCode(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function isOctCode(c) {
    return c >= 48 && c <= 55;
  }
  function isDecCode(c) {
    return c >= 48 && c <= 57;
  }
  function resolveYamlInteger(data) {
    if (data === null)
      return false;
    const max = data.length;
    let index = 0;
    let hasDigits = false;
    if (!max)
      return false;
    let ch = data[index];
    if (ch === "-" || ch === "+") {
      ch = data[++index];
    }
    if (ch === "0") {
      if (index + 1 === max)
        return true;
      ch = data[++index];
      if (ch === "b") {
        index++;
        for (; index < max; index++) {
          ch = data[index];
          if (ch !== "0" && ch !== "1")
            return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
      if (ch === "x") {
        index++;
        for (; index < max; index++) {
          if (!isHexCode(data.charCodeAt(index)))
            return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
      if (ch === "o") {
        index++;
        for (; index < max; index++) {
          if (!isOctCode(data.charCodeAt(index)))
            return false;
          hasDigits = true;
        }
        return hasDigits && isFinite(parseYamlInteger(data));
      }
    }
    for (; index < max; index++) {
      if (!isDecCode(data.charCodeAt(index))) {
        return false;
      }
      hasDigits = true;
    }
    if (!hasDigits)
      return false;
    return isFinite(parseYamlInteger(data));
  }
  function parseYamlInteger(data) {
    let value = data;
    let sign = 1;
    let ch = value[0];
    if (ch === "-" || ch === "+") {
      if (ch === "-")
        sign = -1;
      value = value.slice(1);
      ch = value[0];
    }
    if (value === "0")
      return 0;
    if (ch === "0") {
      if (value[1] === "b")
        return sign * parseInt(value.slice(2), 2);
      if (value[1] === "x")
        return sign * parseInt(value.slice(2), 16);
      if (value[1] === "o")
        return sign * parseInt(value.slice(2), 8);
    }
    return sign * parseInt(value, 10);
  }
  function constructYamlInteger(data) {
    return parseYamlInteger(data);
  }
  function isInteger(object) {
    return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 === 0 && !common2.isNegativeZero(object));
  }
  int = new Type2("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: resolveYamlInteger,
    construct: constructYamlInteger,
    predicate: isInteger,
    represent: {
      binary: function(obj) {
        return obj >= 0 ? "0b" + obj.toString(2) : "-0b" + obj.toString(2).slice(1);
      },
      octal: function(obj) {
        return obj >= 0 ? "0o" + obj.toString(8) : "-0o" + obj.toString(8).slice(1);
      },
      decimal: function(obj) {
        return obj.toString(10);
      },
      hexadecimal: function(obj) {
        return obj >= 0 ? "0x" + obj.toString(16).toUpperCase() : "-0x" + obj.toString(16).toUpperCase().slice(1);
      }
    },
    defaultStyle: "decimal",
    styleAliases: {
      binary: [2, "bin"],
      octal: [8, "oct"],
      decimal: [10, "dec"],
      hexadecimal: [16, "hex"]
    }
  });
  return int;
}
var float;
var hasRequiredFloat;
function requireFloat() {
  if (hasRequiredFloat)
    return float;
  hasRequiredFloat = 1;
  const common2 = requireCommon();
  const Type2 = requireType();
  const YAML_FLOAT_PATTERN = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  const YAML_FLOAT_SPECIAL_PATTERN = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function resolveYamlFloat(data) {
    if (data === null)
      return false;
    if (!YAML_FLOAT_PATTERN.test(data)) {
      return false;
    }
    if (isFinite(parseFloat(data, 10))) {
      return true;
    }
    return YAML_FLOAT_SPECIAL_PATTERN.test(data);
  }
  function constructYamlFloat(data) {
    let value = data.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".indexOf(value[0]) >= 0) {
      value = value.slice(1);
    }
    if (value === ".inf") {
      return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    } else if (value === ".nan") {
      return NaN;
    }
    return sign * parseFloat(value, 10);
  }
  const SCIENTIFIC_WITHOUT_DOT = /^[-+]?[0-9]+e/;
  function representYamlFloat(object, style) {
    if (isNaN(object)) {
      switch (style) {
        case "lowercase":
          return ".nan";
        case "uppercase":
          return ".NAN";
        case "camelcase":
          return ".NaN";
      }
    } else if (Number.POSITIVE_INFINITY === object) {
      switch (style) {
        case "lowercase":
          return ".inf";
        case "uppercase":
          return ".INF";
        case "camelcase":
          return ".Inf";
      }
    } else if (Number.NEGATIVE_INFINITY === object) {
      switch (style) {
        case "lowercase":
          return "-.inf";
        case "uppercase":
          return "-.INF";
        case "camelcase":
          return "-.Inf";
      }
    } else if (common2.isNegativeZero(object)) {
      return "-0.0";
    }
    const res = object.toString(10);
    return SCIENTIFIC_WITHOUT_DOT.test(res) ? res.replace("e", ".e") : res;
  }
  function isFloat(object) {
    return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 !== 0 || common2.isNegativeZero(object));
  }
  float = new Type2("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: resolveYamlFloat,
    construct: constructYamlFloat,
    predicate: isFloat,
    represent: representYamlFloat,
    defaultStyle: "lowercase"
  });
  return float;
}
var json;
var hasRequiredJson;
function requireJson() {
  if (hasRequiredJson)
    return json;
  hasRequiredJson = 1;
  json = requireFailsafe().extend({
    implicit: [
      require_null(),
      requireBool(),
      requireInt(),
      requireFloat()
    ]
  });
  return json;
}
var core;
var hasRequiredCore;
function requireCore() {
  if (hasRequiredCore)
    return core;
  hasRequiredCore = 1;
  core = requireJson();
  return core;
}
var timestamp;
var hasRequiredTimestamp;
function requireTimestamp() {
  if (hasRequiredTimestamp)
    return timestamp;
  hasRequiredTimestamp = 1;
  const Type2 = requireType();
  const YAML_DATE_REGEXP = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  );
  const YAML_TIMESTAMP_REGEXP = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function resolveYamlTimestamp(data) {
    if (data === null)
      return false;
    if (YAML_DATE_REGEXP.exec(data) !== null)
      return true;
    if (YAML_TIMESTAMP_REGEXP.exec(data) !== null)
      return true;
    return false;
  }
  function constructYamlTimestamp(data) {
    let fraction = 0;
    let delta = null;
    let match = YAML_DATE_REGEXP.exec(data);
    if (match === null)
      match = YAML_TIMESTAMP_REGEXP.exec(data);
    if (match === null)
      throw new Error("Date resolve error");
    const year = +match[1];
    const month = +match[2] - 1;
    const day = +match[3];
    if (!match[4]) {
      return new Date(Date.UTC(year, month, day));
    }
    const hour = +match[4];
    const minute = +match[5];
    const second = +match[6];
    if (match[7]) {
      fraction = match[7].slice(0, 3);
      while (fraction.length < 3) {
        fraction += "0";
      }
      fraction = +fraction;
    }
    if (match[9]) {
      const tzHour = +match[10];
      const tzMinute = +(match[11] || 0);
      delta = (tzHour * 60 + tzMinute) * 6e4;
      if (match[9] === "-")
        delta = -delta;
    }
    const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
    if (delta)
      date.setTime(date.getTime() - delta);
    return date;
  }
  function representYamlTimestamp(object) {
    return object.toISOString();
  }
  timestamp = new Type2("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: resolveYamlTimestamp,
    construct: constructYamlTimestamp,
    instanceOf: Date,
    represent: representYamlTimestamp
  });
  return timestamp;
}
var merge;
var hasRequiredMerge;
function requireMerge() {
  if (hasRequiredMerge)
    return merge;
  hasRequiredMerge = 1;
  const Type2 = requireType();
  function resolveYamlMerge(data) {
    return data === "<<" || data === null;
  }
  merge = new Type2("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: resolveYamlMerge
  });
  return merge;
}
var binary;
var hasRequiredBinary;
function requireBinary() {
  if (hasRequiredBinary)
    return binary;
  hasRequiredBinary = 1;
  const Type2 = requireType();
  const BASE64_MAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\n\r";
  function resolveYamlBinary(data) {
    if (data === null)
      return false;
    let bitlen = 0;
    const max = data.length;
    const map2 = BASE64_MAP;
    for (let idx = 0; idx < max; idx++) {
      const code = map2.indexOf(data.charAt(idx));
      if (code > 64)
        continue;
      if (code < 0)
        return false;
      bitlen += 6;
    }
    return bitlen % 8 === 0;
  }
  function constructYamlBinary(data) {
    const input = data.replace(/[\r\n=]/g, "");
    const max = input.length;
    const map2 = BASE64_MAP;
    let bits = 0;
    const result = [];
    for (let idx = 0; idx < max; idx++) {
      if (idx % 4 === 0 && idx) {
        result.push(bits >> 16 & 255);
        result.push(bits >> 8 & 255);
        result.push(bits & 255);
      }
      bits = bits << 6 | map2.indexOf(input.charAt(idx));
    }
    const tailbits = max % 4 * 6;
    if (tailbits === 0) {
      result.push(bits >> 16 & 255);
      result.push(bits >> 8 & 255);
      result.push(bits & 255);
    } else if (tailbits === 18) {
      result.push(bits >> 10 & 255);
      result.push(bits >> 2 & 255);
    } else if (tailbits === 12) {
      result.push(bits >> 4 & 255);
    }
    return new Uint8Array(result);
  }
  function representYamlBinary(object) {
    let result = "";
    let bits = 0;
    const max = object.length;
    const map2 = BASE64_MAP;
    for (let idx = 0; idx < max; idx++) {
      if (idx % 3 === 0 && idx) {
        result += map2[bits >> 18 & 63];
        result += map2[bits >> 12 & 63];
        result += map2[bits >> 6 & 63];
        result += map2[bits & 63];
      }
      bits = (bits << 8) + object[idx];
    }
    const tail = max % 3;
    if (tail === 0) {
      result += map2[bits >> 18 & 63];
      result += map2[bits >> 12 & 63];
      result += map2[bits >> 6 & 63];
      result += map2[bits & 63];
    } else if (tail === 2) {
      result += map2[bits >> 10 & 63];
      result += map2[bits >> 4 & 63];
      result += map2[bits << 2 & 63];
      result += map2[64];
    } else if (tail === 1) {
      result += map2[bits >> 2 & 63];
      result += map2[bits << 4 & 63];
      result += map2[64];
      result += map2[64];
    }
    return result;
  }
  function isBinary(obj) {
    return Object.prototype.toString.call(obj) === "[object Uint8Array]";
  }
  binary = new Type2("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: resolveYamlBinary,
    construct: constructYamlBinary,
    predicate: isBinary,
    represent: representYamlBinary
  });
  return binary;
}
var omap;
var hasRequiredOmap;
function requireOmap() {
  if (hasRequiredOmap)
    return omap;
  hasRequiredOmap = 1;
  const Type2 = requireType();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const _toString = Object.prototype.toString;
  function resolveYamlOmap(data) {
    if (data === null)
      return true;
    const objectKeys = {};
    const object = data;
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      let pairHasKey = false;
      if (_toString.call(pair) !== "[object Object]")
        return false;
      let pairKey;
      for (pairKey in pair) {
        if (_hasOwnProperty.call(pair, pairKey)) {
          if (!pairHasKey)
            pairHasKey = true;
          else
            return false;
        }
      }
      if (!pairHasKey)
        return false;
      if (_hasOwnProperty.call(objectKeys, pairKey))
        return false;
      Object.defineProperty(objectKeys, pairKey, { value: true });
    }
    return true;
  }
  function constructYamlOmap(data) {
    return data !== null ? data : [];
  }
  omap = new Type2("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: resolveYamlOmap,
    construct: constructYamlOmap
  });
  return omap;
}
var pairs;
var hasRequiredPairs;
function requirePairs() {
  if (hasRequiredPairs)
    return pairs;
  hasRequiredPairs = 1;
  const Type2 = requireType();
  const _toString = Object.prototype.toString;
  function resolveYamlPairs(data) {
    if (data === null)
      return true;
    const object = data;
    const result = new Array(object.length);
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      if (_toString.call(pair) !== "[object Object]")
        return false;
      const keys = Object.keys(pair);
      if (keys.length !== 1)
        return false;
      result[index] = [keys[0], pair[keys[0]]];
    }
    return true;
  }
  function constructYamlPairs(data) {
    if (data === null)
      return [];
    const object = data;
    const result = new Array(object.length);
    for (let index = 0, length = object.length; index < length; index += 1) {
      const pair = object[index];
      const keys = Object.keys(pair);
      result[index] = [keys[0], pair[keys[0]]];
    }
    return result;
  }
  pairs = new Type2("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: resolveYamlPairs,
    construct: constructYamlPairs
  });
  return pairs;
}
var set;
var hasRequiredSet;
function requireSet() {
  if (hasRequiredSet)
    return set;
  hasRequiredSet = 1;
  const Type2 = requireType();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  function resolveYamlSet(data) {
    if (data === null)
      return true;
    const object = data;
    for (const key in object) {
      if (_hasOwnProperty.call(object, key)) {
        if (object[key] !== null)
          return false;
      }
    }
    return true;
  }
  function constructYamlSet(data) {
    return data !== null ? data : {};
  }
  set = new Type2("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: resolveYamlSet,
    construct: constructYamlSet
  });
  return set;
}
var _default;
var hasRequired_default;
function require_default() {
  if (hasRequired_default)
    return _default;
  hasRequired_default = 1;
  _default = requireCore().extend({
    implicit: [
      requireTimestamp(),
      requireMerge()
    ],
    explicit: [
      requireBinary(),
      requireOmap(),
      requirePairs(),
      requireSet()
    ]
  });
  return _default;
}
var hasRequiredLoader;
function requireLoader() {
  if (hasRequiredLoader)
    return loader;
  hasRequiredLoader = 1;
  const common2 = requireCommon();
  const YAMLException2 = requireException();
  const makeSnippet = requireSnippet();
  const DEFAULT_SCHEMA2 = require_default();
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const CONTEXT_FLOW_IN = 1;
  const CONTEXT_FLOW_OUT = 2;
  const CONTEXT_BLOCK_IN = 3;
  const CONTEXT_BLOCK_OUT = 4;
  const CHOMPING_CLIP = 1;
  const CHOMPING_STRIP = 2;
  const CHOMPING_KEEP = 3;
  const PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
  const PATTERN_NON_ASCII_LINE_BREAKS = /[\x85\u2028\u2029]/;
  const PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
  const PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
  const PATTERN_TAG_URI = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function _class(obj) {
    return Object.prototype.toString.call(obj);
  }
  function isEol(c) {
    return c === 10 || c === 13;
  }
  function isWhiteSpace(c) {
    return c === 9 || c === 32;
  }
  function isWsOrEol(c) {
    return c === 9 || c === 32 || c === 10 || c === 13;
  }
  function isFlowIndicator(c) {
    return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
  }
  function fromHexCode(c) {
    if (c >= 48 && c <= 57) {
      return c - 48;
    }
    const lc = c | 32;
    if (lc >= 97 && lc <= 102) {
      return lc - 97 + 10;
    }
    return -1;
  }
  function escapedHexLen(c) {
    if (c === 120) {
      return 2;
    }
    if (c === 117) {
      return 4;
    }
    if (c === 85) {
      return 8;
    }
    return 0;
  }
  function fromDecimalCode(c) {
    if (c >= 48 && c <= 57) {
      return c - 48;
    }
    return -1;
  }
  function simpleEscapeSequence(c) {
    switch (c) {
      case 48:
        return "\0";
      case 97:
        return "\x07";
      case 98:
        return "\b";
      case 116:
        return "	";
      case 9:
        return "	";
      case 110:
        return "\n";
      case 118:
        return "\v";
      case 102:
        return "\f";
      case 114:
        return "\r";
      case 101:
        return "\x1B";
      case 32:
        return " ";
      case 34:
        return '"';
      case 47:
        return "/";
      case 92:
        return "\\";
      case 78:
        return "\x85";
      case 95:
        return "\xA0";
      case 76:
        return "\u2028";
      case 80:
        return "\u2029";
      default:
        return "";
    }
  }
  function charFromCodepoint(c) {
    if (c <= 65535) {
      return String.fromCharCode(c);
    }
    return String.fromCharCode(
      (c - 65536 >> 10) + 55296,
      (c - 65536 & 1023) + 56320
    );
  }
  function setProperty(object, key, value) {
    if (key === "__proto__") {
      Object.defineProperty(object, key, {
        configurable: true,
        enumerable: true,
        writable: true,
        value
      });
    } else {
      object[key] = value;
    }
  }
  const simpleEscapeCheck = new Array(256);
  const simpleEscapeMap = new Array(256);
  for (let i = 0; i < 256; i++) {
    simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
    simpleEscapeMap[i] = simpleEscapeSequence(i);
  }
  function State(input, options) {
    this.input = input;
    this.filename = options["filename"] || null;
    this.schema = options["schema"] || DEFAULT_SCHEMA2;
    this.onWarning = options["onWarning"] || null;
    this.legacy = options["legacy"] || false;
    this.json = options["json"] || false;
    this.listener = options["listener"] || null;
    this.maxDepth = typeof options["maxDepth"] === "number" ? options["maxDepth"] : 100;
    this.maxTotalMergeKeys = typeof options["maxTotalMergeKeys"] === "number" ? options["maxTotalMergeKeys"] : 1e4;
    this.implicitTypes = this.schema.compiledImplicit;
    this.typeMap = this.schema.compiledTypeMap;
    this.length = input.length;
    this.position = 0;
    this.line = 0;
    this.lineStart = 0;
    this.lineIndent = 0;
    this.depth = 0;
    this.totalMergeKeys = 0;
    this.firstTabInLine = -1;
    this.documents = [];
    this.anchorMapTransactions = [];
  }
  function generateError(state, message) {
    const mark = {
      name: state.filename,
      buffer: state.input.slice(0, -1),
      // omit trailing \0
      position: state.position,
      line: state.line,
      column: state.position - state.lineStart
    };
    mark.snippet = makeSnippet(mark);
    return new YAMLException2(message, mark);
  }
  function throwError(state, message) {
    throw generateError(state, message);
  }
  function throwWarning(state, message) {
    if (state.onWarning) {
      state.onWarning.call(null, generateError(state, message));
    }
  }
  function storeAnchor(state, name, value) {
    const transactions = state.anchorMapTransactions;
    if (transactions.length !== 0) {
      const transaction = transactions[transactions.length - 1];
      if (!_hasOwnProperty.call(transaction, name)) {
        transaction[name] = {
          existed: _hasOwnProperty.call(state.anchorMap, name),
          value: state.anchorMap[name]
        };
      }
    }
    state.anchorMap[name] = value;
  }
  function beginAnchorTransaction(state) {
    state.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function commitAnchorTransaction(state) {
    const transaction = state.anchorMapTransactions.pop();
    const transactions = state.anchorMapTransactions;
    if (transactions.length === 0)
      return;
    const parent = transactions[transactions.length - 1];
    const names = Object.keys(transaction);
    for (let index = 0, length = names.length; index < length; index += 1) {
      const name = names[index];
      if (!_hasOwnProperty.call(parent, name)) {
        parent[name] = transaction[name];
      }
    }
  }
  function rollbackAnchorTransaction(state) {
    const transaction = state.anchorMapTransactions.pop();
    const names = Object.keys(transaction);
    for (let index = names.length - 1; index >= 0; index -= 1) {
      const entry = transaction[names[index]];
      if (entry.existed) {
        state.anchorMap[names[index]] = entry.value;
      } else {
        delete state.anchorMap[names[index]];
      }
    }
  }
  function snapshotState(state) {
    return {
      position: state.position,
      line: state.line,
      lineStart: state.lineStart,
      lineIndent: state.lineIndent,
      firstTabInLine: state.firstTabInLine,
      tag: state.tag,
      anchor: state.anchor,
      kind: state.kind,
      result: state.result
    };
  }
  function restoreState(state, snapshot) {
    state.position = snapshot.position;
    state.line = snapshot.line;
    state.lineStart = snapshot.lineStart;
    state.lineIndent = snapshot.lineIndent;
    state.firstTabInLine = snapshot.firstTabInLine;
    state.tag = snapshot.tag;
    state.anchor = snapshot.anchor;
    state.kind = snapshot.kind;
    state.result = snapshot.result;
  }
  const directiveHandlers = {
    YAML: function handleYamlDirective(state, name, args) {
      if (state.version !== null) {
        throwError(state, "duplication of %YAML directive");
      }
      if (args.length !== 1) {
        throwError(state, "YAML directive accepts exactly one argument");
      }
      const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
      if (match === null) {
        throwError(state, "ill-formed argument of the YAML directive");
      }
      const major = parseInt(match[1], 10);
      const minor = parseInt(match[2], 10);
      if (major !== 1) {
        throwError(state, "unacceptable YAML version of the document");
      }
      state.version = args[0];
      state.checkLineBreaks = minor < 2;
      if (minor !== 1 && minor !== 2) {
        throwWarning(state, "unsupported YAML version of the document");
      }
    },
    TAG: function handleTagDirective(state, name, args) {
      let prefix;
      if (args.length !== 2) {
        throwError(state, "TAG directive accepts exactly two arguments");
      }
      const handle2 = args[0];
      prefix = args[1];
      if (!PATTERN_TAG_HANDLE.test(handle2)) {
        throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
      }
      if (_hasOwnProperty.call(state.tagMap, handle2)) {
        throwError(state, 'there is a previously declared suffix for "' + handle2 + '" tag handle');
      }
      if (!PATTERN_TAG_URI.test(prefix)) {
        throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
      }
      try {
        prefix = decodeURIComponent(prefix);
      } catch (err) {
        throwError(state, "tag prefix is malformed: " + prefix);
      }
      state.tagMap[handle2] = prefix;
    }
  };
  function captureSegment(state, start, end, checkJson) {
    if (start < end) {
      const _result = state.input.slice(start, end);
      if (checkJson) {
        for (let _position = 0, _length = _result.length; _position < _length; _position += 1) {
          const _character = _result.charCodeAt(_position);
          if (!(_character === 9 || _character >= 32 && _character <= 1114111)) {
            throwError(state, "expected valid JSON character");
          }
        }
      } else if (PATTERN_NON_PRINTABLE.test(_result)) {
        throwError(state, "the stream contains non-printable characters");
      }
      state.result += _result;
    }
  }
  function chargeMergeWork(state) {
    state.totalMergeKeys++;
    if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) {
      throwError(state, "merge keys exceeded maxTotalMergeKeys (" + state.maxTotalMergeKeys + ")");
    }
  }
  function mergeMappings(state, destination, source, overridableKeys) {
    if (!common2.isObject(source)) {
      throwError(state, "cannot merge mappings; the provided source object is unacceptable");
    }
    chargeMergeWork(state);
    const sourceKeys = Object.keys(source);
    for (let index = 0, quantity = sourceKeys.length; index < quantity; index += 1) {
      const key = sourceKeys[index];
      chargeMergeWork(state);
      if (!_hasOwnProperty.call(destination, key)) {
        setProperty(destination, key, source[key]);
        overridableKeys[key] = true;
      }
    }
  }
  function storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, startLine, startLineStart, startPos) {
    if (Array.isArray(keyNode)) {
      keyNode = Array.prototype.slice.call(keyNode);
      for (let index = 0, quantity = keyNode.length; index < quantity; index += 1) {
        if (Array.isArray(keyNode[index])) {
          throwError(state, "nested arrays are not supported inside keys");
        }
        if (typeof keyNode === "object" && _class(keyNode[index]) === "[object Object]") {
          keyNode[index] = "[object Object]";
        }
      }
    }
    if (typeof keyNode === "object" && _class(keyNode) === "[object Object]") {
      keyNode = "[object Object]";
    }
    keyNode = String(keyNode);
    if (_result === null) {
      _result = {};
    }
    if (keyTag === "tag:yaml.org,2002:merge") {
      if (Array.isArray(valueNode)) {
        if (valueNode.length > 100) {
          throwError(state, "abnormal merge sequence size");
        }
        for (let index = 0, quantity = valueNode.length; index < quantity; index += 1) {
          mergeMappings(state, _result, valueNode[index], overridableKeys);
        }
      } else {
        mergeMappings(state, _result, valueNode, overridableKeys);
      }
    } else {
      if (!state.json && !_hasOwnProperty.call(overridableKeys, keyNode) && _hasOwnProperty.call(_result, keyNode)) {
        state.line = startLine || state.line;
        state.lineStart = startLineStart || state.lineStart;
        state.position = startPos || state.position;
        throwError(state, "duplicated mapping key");
      }
      setProperty(_result, keyNode, valueNode);
      delete overridableKeys[keyNode];
    }
    return _result;
  }
  function readLineBreak(state) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 10) {
      state.position++;
    } else if (ch === 13) {
      state.position++;
      if (state.input.charCodeAt(state.position) === 10) {
        state.position++;
      }
    } else {
      throwError(state, "a line break is expected");
    }
    state.line += 1;
    state.lineStart = state.position;
    state.firstTabInLine = -1;
  }
  function skipSeparationSpace(state, allowComments, checkIndent) {
    let lineBreaks = 0;
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      while (isWhiteSpace(ch)) {
        if (ch === 9 && state.firstTabInLine === -1) {
          state.firstTabInLine = state.position;
        }
        ch = state.input.charCodeAt(++state.position);
      }
      if (allowComments && ch === 35) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (ch !== 10 && ch !== 13 && ch !== 0);
      }
      if (isEol(ch)) {
        readLineBreak(state);
        ch = state.input.charCodeAt(state.position);
        lineBreaks++;
        state.lineIndent = 0;
        while (ch === 32) {
          state.lineIndent++;
          ch = state.input.charCodeAt(++state.position);
        }
      } else {
        break;
      }
    }
    if (checkIndent !== -1 && lineBreaks !== 0 && state.lineIndent < checkIndent) {
      throwWarning(state, "deficient indentation");
    }
    return lineBreaks;
  }
  function testDocumentSeparator(state) {
    let _position = state.position;
    let ch = state.input.charCodeAt(_position);
    if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(_position + 1) && ch === state.input.charCodeAt(_position + 2)) {
      _position += 3;
      ch = state.input.charCodeAt(_position);
      if (ch === 0 || isWsOrEol(ch)) {
        return true;
      }
    }
    return false;
  }
  function writeFoldedLines(state, count) {
    if (count === 1) {
      state.result += " ";
    } else if (count > 1) {
      state.result += common2.repeat("\n", count - 1);
    }
  }
  function readPlainScalar(state, nodeIndent, withinFlowCollection) {
    let captureStart;
    let captureEnd;
    let hasPendingContent;
    let _line;
    let _lineStart;
    let _lineIndent;
    const _kind = state.kind;
    const _result = state.result;
    let ch = state.input.charCodeAt(state.position);
    if (isWsOrEol(ch) || isFlowIndicator(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96) {
      return false;
    }
    if (ch === 63 || ch === 45) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEol(following) || withinFlowCollection && isFlowIndicator(following)) {
        return false;
      }
    }
    state.kind = "scalar";
    state.result = "";
    captureStart = captureEnd = state.position;
    hasPendingContent = false;
    while (ch !== 0) {
      if (ch === 58) {
        const following = state.input.charCodeAt(state.position + 1);
        if (isWsOrEol(following) || withinFlowCollection && isFlowIndicator(following)) {
          break;
        }
      } else if (ch === 35) {
        const preceding = state.input.charCodeAt(state.position - 1);
        if (isWsOrEol(preceding)) {
          break;
        }
      } else if (state.position === state.lineStart && testDocumentSeparator(state) || withinFlowCollection && isFlowIndicator(ch)) {
        break;
      } else if (isEol(ch)) {
        _line = state.line;
        _lineStart = state.lineStart;
        _lineIndent = state.lineIndent;
        skipSeparationSpace(state, false, -1);
        if (state.lineIndent >= nodeIndent) {
          hasPendingContent = true;
          ch = state.input.charCodeAt(state.position);
          continue;
        } else {
          state.position = captureEnd;
          state.line = _line;
          state.lineStart = _lineStart;
          state.lineIndent = _lineIndent;
          break;
        }
      }
      if (hasPendingContent) {
        captureSegment(state, captureStart, captureEnd, false);
        writeFoldedLines(state, state.line - _line);
        captureStart = captureEnd = state.position;
        hasPendingContent = false;
      }
      if (!isWhiteSpace(ch)) {
        captureEnd = state.position + 1;
      }
      ch = state.input.charCodeAt(++state.position);
    }
    captureSegment(state, captureStart, captureEnd, false);
    if (state.result) {
      return true;
    }
    state.kind = _kind;
    state.result = _result;
    return false;
  }
  function readSingleQuotedScalar(state, nodeIndent) {
    let captureStart;
    let captureEnd;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 39) {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    state.position++;
    captureStart = captureEnd = state.position;
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      if (ch === 39) {
        captureSegment(state, captureStart, state.position, true);
        ch = state.input.charCodeAt(++state.position);
        if (ch === 39) {
          captureStart = state.position;
          state.position++;
          captureEnd = state.position;
        } else {
          return true;
        }
      } else if (isEol(ch)) {
        captureSegment(state, captureStart, captureEnd, true);
        writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
        captureStart = captureEnd = state.position;
      } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
        throwError(state, "unexpected end of the document within a single quoted scalar");
      } else {
        state.position++;
        if (!isWhiteSpace(ch)) {
          captureEnd = state.position;
        }
      }
    }
    throwError(state, "unexpected end of the stream within a single quoted scalar");
  }
  function readDoubleQuotedScalar(state, nodeIndent) {
    let captureStart;
    let captureEnd;
    let tmp;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 34) {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    state.position++;
    captureStart = captureEnd = state.position;
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      if (ch === 34) {
        captureSegment(state, captureStart, state.position, true);
        state.position++;
        return true;
      } else if (ch === 92) {
        captureSegment(state, captureStart, state.position, true);
        ch = state.input.charCodeAt(++state.position);
        if (isEol(ch)) {
          skipSeparationSpace(state, false, nodeIndent);
        } else if (ch < 256 && simpleEscapeCheck[ch]) {
          state.result += simpleEscapeMap[ch];
          state.position++;
        } else if ((tmp = escapedHexLen(ch)) > 0) {
          let hexLength = tmp;
          let hexResult = 0;
          for (; hexLength > 0; hexLength--) {
            ch = state.input.charCodeAt(++state.position);
            if ((tmp = fromHexCode(ch)) >= 0) {
              hexResult = (hexResult << 4) + tmp;
            } else {
              throwError(state, "expected hexadecimal character");
            }
          }
          state.result += charFromCodepoint(hexResult);
          state.position++;
        } else {
          throwError(state, "unknown escape sequence");
        }
        captureStart = captureEnd = state.position;
      } else if (isEol(ch)) {
        captureSegment(state, captureStart, captureEnd, true);
        writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
        captureStart = captureEnd = state.position;
      } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
        throwError(state, "unexpected end of the document within a double quoted scalar");
      } else {
        state.position++;
        if (!isWhiteSpace(ch)) {
          captureEnd = state.position;
        }
      }
    }
    throwError(state, "unexpected end of the stream within a double quoted scalar");
  }
  function readFlowCollection(state, nodeIndent) {
    let readNext = true;
    let _line;
    let _lineStart;
    let _pos;
    const _tag = state.tag;
    let _result;
    const _anchor = state.anchor;
    let terminator;
    let isPair;
    let isExplicitPair;
    let isMapping;
    const overridableKeys = /* @__PURE__ */ Object.create(null);
    let keyNode;
    let keyTag;
    let valueNode;
    let ch = state.input.charCodeAt(state.position);
    if (ch === 91) {
      terminator = 93;
      isMapping = false;
      _result = [];
    } else if (ch === 123) {
      terminator = 125;
      isMapping = true;
      _result = {};
    } else {
      return false;
    }
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    ch = state.input.charCodeAt(++state.position);
    while (ch !== 0) {
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if (ch === terminator) {
        state.position++;
        state.tag = _tag;
        state.anchor = _anchor;
        state.kind = isMapping ? "mapping" : "sequence";
        state.result = _result;
        return true;
      } else if (!readNext) {
        throwError(state, "missed comma between flow collection entries");
      } else if (ch === 44) {
        throwError(state, "expected the node content, but found ','");
      }
      keyTag = keyNode = valueNode = null;
      isPair = isExplicitPair = false;
      if (ch === 63) {
        const following = state.input.charCodeAt(state.position + 1);
        if (isWsOrEol(following)) {
          isPair = isExplicitPair = true;
          state.position++;
          skipSeparationSpace(state, true, nodeIndent);
        }
      }
      _line = state.line;
      _lineStart = state.lineStart;
      _pos = state.position;
      composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
      keyTag = state.tag;
      keyNode = state.result;
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if ((isExplicitPair || state.line === _line) && ch === 58) {
        isPair = true;
        ch = state.input.charCodeAt(++state.position);
        skipSeparationSpace(state, true, nodeIndent);
        composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
        valueNode = state.result;
      }
      if (isMapping) {
        storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos);
      } else if (isPair) {
        _result.push(storeMappingPair(state, null, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos));
      } else {
        _result.push(keyNode);
      }
      skipSeparationSpace(state, true, nodeIndent);
      ch = state.input.charCodeAt(state.position);
      if (ch === 44) {
        readNext = true;
        ch = state.input.charCodeAt(++state.position);
      } else {
        readNext = false;
      }
    }
    throwError(state, "unexpected end of the stream within a flow collection");
  }
  function readBlockScalar(state, nodeIndent) {
    let folding;
    let chomping = CHOMPING_CLIP;
    let didReadContent = false;
    let detectedIndent = false;
    let textIndent = nodeIndent;
    let emptyLines = 0;
    let atMoreIndented = false;
    let tmp;
    let ch = state.input.charCodeAt(state.position);
    if (ch === 124) {
      folding = false;
    } else if (ch === 62) {
      folding = true;
    } else {
      return false;
    }
    state.kind = "scalar";
    state.result = "";
    while (ch !== 0) {
      ch = state.input.charCodeAt(++state.position);
      if (ch === 43 || ch === 45) {
        if (CHOMPING_CLIP === chomping) {
          chomping = ch === 43 ? CHOMPING_KEEP : CHOMPING_STRIP;
        } else {
          throwError(state, "repeat of a chomping mode identifier");
        }
      } else if ((tmp = fromDecimalCode(ch)) >= 0) {
        if (tmp === 0) {
          throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
        } else if (!detectedIndent) {
          textIndent = nodeIndent + tmp - 1;
          detectedIndent = true;
        } else {
          throwError(state, "repeat of an indentation width identifier");
        }
      } else {
        break;
      }
    }
    if (isWhiteSpace(ch)) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (isWhiteSpace(ch));
      if (ch === 35) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (!isEol(ch) && ch !== 0);
      }
    }
    while (ch !== 0) {
      readLineBreak(state);
      state.lineIndent = 0;
      ch = state.input.charCodeAt(state.position);
      while ((!detectedIndent || state.lineIndent < textIndent) && ch === 32) {
        state.lineIndent++;
        ch = state.input.charCodeAt(++state.position);
      }
      if (!detectedIndent && state.lineIndent > textIndent) {
        textIndent = state.lineIndent;
      }
      if (isEol(ch)) {
        emptyLines++;
        continue;
      }
      if (!detectedIndent && textIndent === 0) {
        throwError(state, "missing indentation for block scalar");
      }
      if (state.lineIndent < textIndent) {
        if (chomping === CHOMPING_KEEP) {
          state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
        } else if (chomping === CHOMPING_CLIP) {
          if (didReadContent) {
            state.result += "\n";
          }
        }
        break;
      }
      if (folding) {
        if (isWhiteSpace(ch)) {
          atMoreIndented = true;
          state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
        } else if (atMoreIndented) {
          atMoreIndented = false;
          state.result += common2.repeat("\n", emptyLines + 1);
        } else if (emptyLines === 0) {
          if (didReadContent) {
            state.result += " ";
          }
        } else {
          state.result += common2.repeat("\n", emptyLines);
        }
      } else {
        state.result += common2.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
      }
      didReadContent = true;
      detectedIndent = true;
      emptyLines = 0;
      const captureStart = state.position;
      while (!isEol(ch) && ch !== 0) {
        ch = state.input.charCodeAt(++state.position);
      }
      captureSegment(state, captureStart, state.position, false);
    }
    return true;
  }
  function readBlockSequence(state, nodeIndent) {
    const _tag = state.tag;
    const _anchor = state.anchor;
    const _result = [];
    let detected = false;
    if (state.firstTabInLine !== -1)
      return false;
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      if (state.firstTabInLine !== -1) {
        state.position = state.firstTabInLine;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (ch !== 45) {
        break;
      }
      const following = state.input.charCodeAt(state.position + 1);
      if (!isWsOrEol(following)) {
        break;
      }
      detected = true;
      state.position++;
      if (skipSeparationSpace(state, true, -1)) {
        if (state.lineIndent <= nodeIndent) {
          _result.push(null);
          ch = state.input.charCodeAt(state.position);
          continue;
        }
      }
      const _line = state.line;
      composeNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
      _result.push(state.result);
      skipSeparationSpace(state, true, -1);
      ch = state.input.charCodeAt(state.position);
      if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
        throwError(state, "bad indentation of a sequence entry");
      } else if (state.lineIndent < nodeIndent) {
        break;
      }
    }
    if (detected) {
      state.tag = _tag;
      state.anchor = _anchor;
      state.kind = "sequence";
      state.result = _result;
      return true;
    }
    return false;
  }
  function readBlockMapping(state, nodeIndent, flowIndent) {
    let allowCompact;
    let _keyLine;
    let _keyLineStart;
    let _keyPos;
    const _tag = state.tag;
    const _anchor = state.anchor;
    const _result = {};
    const overridableKeys = /* @__PURE__ */ Object.create(null);
    let keyTag = null;
    let keyNode = null;
    let valueNode = null;
    let atExplicitKey = false;
    let detected = false;
    if (state.firstTabInLine !== -1)
      return false;
    if (state.anchor !== null) {
      storeAnchor(state, state.anchor, _result);
    }
    let ch = state.input.charCodeAt(state.position);
    while (ch !== 0) {
      if (!atExplicitKey && state.firstTabInLine !== -1) {
        state.position = state.firstTabInLine;
        throwError(state, "tab characters must not be used in indentation");
      }
      const following = state.input.charCodeAt(state.position + 1);
      const _line = state.line;
      if ((ch === 63 || ch === 58) && isWsOrEol(following)) {
        if (ch === 63) {
          if (atExplicitKey) {
            storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
            keyTag = keyNode = valueNode = null;
          }
          detected = true;
          atExplicitKey = true;
          allowCompact = true;
        } else if (atExplicitKey) {
          atExplicitKey = false;
          allowCompact = true;
        } else {
          throwError(state, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line");
        }
        state.position += 1;
        ch = following;
      } else {
        _keyLine = state.line;
        _keyLineStart = state.lineStart;
        _keyPos = state.position;
        if (!composeNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) {
          break;
        }
        if (state.line === _line) {
          ch = state.input.charCodeAt(state.position);
          while (isWhiteSpace(ch)) {
            ch = state.input.charCodeAt(++state.position);
          }
          if (ch === 58) {
            ch = state.input.charCodeAt(++state.position);
            if (!isWsOrEol(ch)) {
              throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
            }
            if (atExplicitKey) {
              storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
              keyTag = keyNode = valueNode = null;
            }
            detected = true;
            atExplicitKey = false;
            allowCompact = false;
            keyTag = state.tag;
            keyNode = state.result;
          } else if (detected) {
            throwError(state, "can not read an implicit mapping pair; a colon is missed");
          } else {
            state.tag = _tag;
            state.anchor = _anchor;
            return true;
          }
        } else if (detected) {
          throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
        } else {
          state.tag = _tag;
          state.anchor = _anchor;
          return true;
        }
      }
      if (state.line === _line || state.lineIndent > nodeIndent) {
        if (atExplicitKey) {
          _keyLine = state.line;
          _keyLineStart = state.lineStart;
          _keyPos = state.position;
        }
        if (composeNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, allowCompact)) {
          if (atExplicitKey) {
            keyNode = state.result;
          } else {
            valueNode = state.result;
          }
        }
        if (!atExplicitKey) {
          storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _keyLine, _keyLineStart, _keyPos);
          keyTag = keyNode = valueNode = null;
        }
        skipSeparationSpace(state, true, -1);
        ch = state.input.charCodeAt(state.position);
      }
      if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
        throwError(state, "bad indentation of a mapping entry");
      } else if (state.lineIndent < nodeIndent) {
        break;
      }
    }
    if (atExplicitKey) {
      storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
    }
    if (detected) {
      state.tag = _tag;
      state.anchor = _anchor;
      state.kind = "mapping";
      state.result = _result;
    }
    return detected;
  }
  function readTagProperty(state) {
    let isVerbatim = false;
    let isNamed = false;
    let tagHandle;
    let tagName;
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 33)
      return false;
    if (state.tag !== null) {
      throwError(state, "duplication of a tag property");
    }
    ch = state.input.charCodeAt(++state.position);
    if (ch === 60) {
      isVerbatim = true;
      ch = state.input.charCodeAt(++state.position);
    } else if (ch === 33) {
      isNamed = true;
      tagHandle = "!!";
      ch = state.input.charCodeAt(++state.position);
    } else {
      tagHandle = "!";
    }
    let _position = state.position;
    if (isVerbatim) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (ch !== 0 && ch !== 62);
      if (state.position < state.length) {
        tagName = state.input.slice(_position, state.position);
        ch = state.input.charCodeAt(++state.position);
      } else {
        throwError(state, "unexpected end of the stream within a verbatim tag");
      }
    } else {
      while (ch !== 0 && !isWsOrEol(ch)) {
        if (ch === 33) {
          if (!isNamed) {
            tagHandle = state.input.slice(_position - 1, state.position + 1);
            if (!PATTERN_TAG_HANDLE.test(tagHandle)) {
              throwError(state, "named tag handle cannot contain such characters");
            }
            isNamed = true;
            _position = state.position + 1;
          } else {
            throwError(state, "tag suffix cannot contain exclamation marks");
          }
        }
        ch = state.input.charCodeAt(++state.position);
      }
      tagName = state.input.slice(_position, state.position);
      if (PATTERN_FLOW_INDICATORS.test(tagName)) {
        throwError(state, "tag suffix cannot contain flow indicator characters");
      }
    }
    if (tagName && !PATTERN_TAG_URI.test(tagName)) {
      throwError(state, "tag name cannot contain such characters: " + tagName);
    }
    try {
      tagName = decodeURIComponent(tagName);
    } catch (err) {
      throwError(state, "tag name is malformed: " + tagName);
    }
    if (isVerbatim) {
      state.tag = tagName;
    } else if (_hasOwnProperty.call(state.tagMap, tagHandle)) {
      state.tag = state.tagMap[tagHandle] + tagName;
    } else if (tagHandle === "!") {
      state.tag = "!" + tagName;
    } else if (tagHandle === "!!") {
      state.tag = "tag:yaml.org,2002:" + tagName;
    } else {
      throwError(state, 'undeclared tag handle "' + tagHandle + '"');
    }
    return true;
  }
  function readAnchorProperty(state) {
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 38)
      return false;
    if (state.anchor !== null) {
      throwError(state, "duplication of an anchor property");
    }
    ch = state.input.charCodeAt(++state.position);
    const _position = state.position;
    while (ch !== 0 && !isWsOrEol(ch) && !isFlowIndicator(ch)) {
      ch = state.input.charCodeAt(++state.position);
    }
    if (state.position === _position) {
      throwError(state, "name of an anchor node must contain at least one character");
    }
    state.anchor = state.input.slice(_position, state.position);
    return true;
  }
  function readAlias(state) {
    let ch = state.input.charCodeAt(state.position);
    if (ch !== 42)
      return false;
    ch = state.input.charCodeAt(++state.position);
    const _position = state.position;
    while (ch !== 0 && !isWsOrEol(ch) && !isFlowIndicator(ch)) {
      ch = state.input.charCodeAt(++state.position);
    }
    if (state.position === _position) {
      throwError(state, "name of an alias node must contain at least one character");
    }
    const alias = state.input.slice(_position, state.position);
    if (!_hasOwnProperty.call(state.anchorMap, alias)) {
      throwError(state, 'unidentified alias "' + alias + '"');
    }
    state.result = state.anchorMap[alias];
    skipSeparationSpace(state, true, -1);
    return true;
  }
  function tryReadBlockMappingFromProperty(state, propertyStart, nodeIndent, flowIndent) {
    const fallbackState = snapshotState(state);
    beginAnchorTransaction(state);
    restoreState(state, propertyStart);
    state.tag = null;
    state.anchor = null;
    state.kind = null;
    state.result = null;
    if (readBlockMapping(state, nodeIndent, flowIndent) && state.kind === "mapping") {
      commitAnchorTransaction(state);
      return true;
    }
    rollbackAnchorTransaction(state);
    restoreState(state, fallbackState);
    return false;
  }
  function composeNode(state, parentIndent, nodeContext, allowToSeek, allowCompact) {
    let allowBlockScalars;
    let allowBlockCollections;
    let indentStatus = 1;
    let atNewLine = false;
    let hasContent = false;
    let propertyStart = null;
    let type2;
    let flowIndent;
    let blockIndent;
    if (state.depth >= state.maxDepth) {
      throwError(state, "nesting exceeded maxDepth (" + state.maxDepth + ")");
    }
    state.depth += 1;
    if (state.listener !== null) {
      state.listener("open", state);
    }
    state.tag = null;
    state.anchor = null;
    state.kind = null;
    state.result = null;
    const allowBlockStyles = allowBlockScalars = allowBlockCollections = CONTEXT_BLOCK_OUT === nodeContext || CONTEXT_BLOCK_IN === nodeContext;
    if (allowToSeek) {
      if (skipSeparationSpace(state, true, -1)) {
        atNewLine = true;
        if (state.lineIndent > parentIndent) {
          indentStatus = 1;
        } else if (state.lineIndent === parentIndent) {
          indentStatus = 0;
        } else if (state.lineIndent < parentIndent) {
          indentStatus = -1;
        }
      }
    }
    if (indentStatus === 1) {
      while (true) {
        const ch = state.input.charCodeAt(state.position);
        const propertyState = snapshotState(state);
        if (atNewLine && (ch === 33 && state.tag !== null || ch === 38 && state.anchor !== null)) {
          break;
        }
        if (!readTagProperty(state) && !readAnchorProperty(state)) {
          break;
        }
        if (propertyStart === null) {
          propertyStart = propertyState;
        }
        if (skipSeparationSpace(state, true, -1)) {
          atNewLine = true;
          allowBlockCollections = allowBlockStyles;
          if (state.lineIndent > parentIndent) {
            indentStatus = 1;
          } else if (state.lineIndent === parentIndent) {
            indentStatus = 0;
          } else if (state.lineIndent < parentIndent) {
            indentStatus = -1;
          }
        } else {
          allowBlockCollections = false;
        }
      }
    }
    if (allowBlockCollections) {
      allowBlockCollections = atNewLine || allowCompact;
    }
    if (indentStatus === 1 || CONTEXT_BLOCK_OUT === nodeContext) {
      if (CONTEXT_FLOW_IN === nodeContext || CONTEXT_FLOW_OUT === nodeContext) {
        flowIndent = parentIndent;
      } else {
        flowIndent = parentIndent + 1;
      }
      blockIndent = state.position - state.lineStart;
      if (indentStatus === 1) {
        if (allowBlockCollections && (readBlockSequence(state, blockIndent) || readBlockMapping(state, blockIndent, flowIndent)) || readFlowCollection(state, flowIndent)) {
          hasContent = true;
        } else {
          const ch = state.input.charCodeAt(state.position);
          if (propertyStart !== null && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62 && tryReadBlockMappingFromProperty(
            state,
            propertyStart,
            propertyStart.position - propertyStart.lineStart,
            flowIndent
          )) {
            hasContent = true;
          } else if (allowBlockScalars && readBlockScalar(state, flowIndent) || readSingleQuotedScalar(state, flowIndent) || readDoubleQuotedScalar(state, flowIndent)) {
            hasContent = true;
          } else if (readAlias(state)) {
            hasContent = true;
            if (state.tag !== null || state.anchor !== null) {
              throwError(state, "alias node should not have any properties");
            }
          } else if (readPlainScalar(state, flowIndent, CONTEXT_FLOW_IN === nodeContext)) {
            hasContent = true;
            if (state.tag === null) {
              state.tag = "?";
            }
          }
          if (state.anchor !== null) {
            storeAnchor(state, state.anchor, state.result);
          }
        }
      } else if (indentStatus === 0) {
        hasContent = allowBlockCollections && readBlockSequence(state, blockIndent);
      }
    }
    if (state.tag === null) {
      if (state.anchor !== null) {
        storeAnchor(state, state.anchor, state.result);
      }
    } else if (state.tag === "?") {
      if (state.result !== null && state.kind !== "scalar") {
        throwError(state, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + state.kind + '"');
      }
      for (let typeIndex = 0, typeQuantity = state.implicitTypes.length; typeIndex < typeQuantity; typeIndex += 1) {
        type2 = state.implicitTypes[typeIndex];
        if (type2.resolve(state.result)) {
          state.result = type2.construct(state.result);
          state.tag = type2.tag;
          if (state.anchor !== null) {
            storeAnchor(state, state.anchor, state.result);
          }
          break;
        }
      }
    } else if (state.tag !== "!") {
      if (_hasOwnProperty.call(state.typeMap[state.kind || "fallback"], state.tag)) {
        type2 = state.typeMap[state.kind || "fallback"][state.tag];
      } else {
        type2 = null;
        const typeList = state.typeMap.multi[state.kind || "fallback"];
        for (let typeIndex = 0, typeQuantity = typeList.length; typeIndex < typeQuantity; typeIndex += 1) {
          if (state.tag.slice(0, typeList[typeIndex].tag.length) === typeList[typeIndex].tag) {
            type2 = typeList[typeIndex];
            break;
          }
        }
      }
      if (!type2) {
        throwError(state, "unknown tag !<" + state.tag + ">");
      }
      if (state.result !== null && type2.kind !== state.kind) {
        throwError(state, "unacceptable node kind for !<" + state.tag + '> tag; it should be "' + type2.kind + '", not "' + state.kind + '"');
      }
      if (!type2.resolve(state.result, state.tag)) {
        throwError(state, "cannot resolve a node with !<" + state.tag + "> explicit tag");
      } else {
        state.result = type2.construct(state.result, state.tag);
        if (state.anchor !== null) {
          storeAnchor(state, state.anchor, state.result);
        }
      }
    }
    if (state.listener !== null) {
      state.listener("close", state);
    }
    state.depth -= 1;
    return state.tag !== null || state.anchor !== null || hasContent;
  }
  function readDocument(state) {
    const documentStart = state.position;
    let hasDirectives = false;
    let ch;
    state.version = null;
    state.checkLineBreaks = state.legacy;
    state.tagMap = /* @__PURE__ */ Object.create(null);
    state.anchorMap = /* @__PURE__ */ Object.create(null);
    while ((ch = state.input.charCodeAt(state.position)) !== 0) {
      skipSeparationSpace(state, true, -1);
      ch = state.input.charCodeAt(state.position);
      if (state.lineIndent > 0 || ch !== 37) {
        break;
      }
      hasDirectives = true;
      ch = state.input.charCodeAt(++state.position);
      let _position = state.position;
      while (ch !== 0 && !isWsOrEol(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      const directiveName = state.input.slice(_position, state.position);
      const directiveArgs = [];
      if (directiveName.length < 1) {
        throwError(state, "directive name must not be less than one character in length");
      }
      while (ch !== 0) {
        while (isWhiteSpace(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        if (ch === 35) {
          do {
            ch = state.input.charCodeAt(++state.position);
          } while (ch !== 0 && !isEol(ch));
          break;
        }
        if (isEol(ch))
          break;
        _position = state.position;
        while (ch !== 0 && !isWsOrEol(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        directiveArgs.push(state.input.slice(_position, state.position));
      }
      if (ch !== 0)
        readLineBreak(state);
      if (_hasOwnProperty.call(directiveHandlers, directiveName)) {
        directiveHandlers[directiveName](state, directiveName, directiveArgs);
      } else {
        throwWarning(state, 'unknown document directive "' + directiveName + '"');
      }
    }
    skipSeparationSpace(state, true, -1);
    if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45) {
      state.position += 3;
      skipSeparationSpace(state, true, -1);
    } else if (hasDirectives) {
      throwError(state, "directives end mark is expected");
    }
    composeNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, true);
    skipSeparationSpace(state, true, -1);
    if (state.checkLineBreaks && PATTERN_NON_ASCII_LINE_BREAKS.test(state.input.slice(documentStart, state.position))) {
      throwWarning(state, "non-ASCII line breaks are interpreted as content");
    }
    state.documents.push(state.result);
    if (state.position === state.lineStart && testDocumentSeparator(state)) {
      if (state.input.charCodeAt(state.position) === 46) {
        state.position += 3;
        skipSeparationSpace(state, true, -1);
      }
      return;
    }
    if (state.position < state.length - 1) {
      throwError(state, "end of the stream or a document separator is expected");
    }
  }
  function loadDocuments(input, options) {
    input = String(input);
    options = options || {};
    if (input.length !== 0) {
      if (input.charCodeAt(input.length - 1) !== 10 && input.charCodeAt(input.length - 1) !== 13) {
        input += "\n";
      }
      if (input.charCodeAt(0) === 65279) {
        input = input.slice(1);
      }
    }
    const state = new State(input, options);
    const nullpos = input.indexOf("\0");
    if (nullpos !== -1) {
      state.position = nullpos;
      throwError(state, "null byte is not allowed in input");
    }
    state.input += "\0";
    while (state.input.charCodeAt(state.position) === 32) {
      state.lineIndent += 1;
      state.position += 1;
    }
    while (state.position < state.length - 1) {
      readDocument(state);
    }
    return state.documents;
  }
  function loadAll2(input, iterator, options) {
    if (iterator !== null && typeof iterator === "object" && typeof options === "undefined") {
      options = iterator;
      iterator = null;
    }
    const documents = loadDocuments(input, options);
    if (typeof iterator !== "function") {
      return documents;
    }
    for (let index = 0, length = documents.length; index < length; index += 1) {
      iterator(documents[index]);
    }
  }
  function load2(input, options) {
    const documents = loadDocuments(input, options);
    if (documents.length === 0) {
      return void 0;
    } else if (documents.length === 1) {
      return documents[0];
    }
    throw new YAMLException2("expected a single document in the stream, but found more");
  }
  loader.loadAll = loadAll2;
  loader.load = load2;
  return loader;
}
var dumper = {};
var hasRequiredDumper;
function requireDumper() {
  if (hasRequiredDumper)
    return dumper;
  hasRequiredDumper = 1;
  const common2 = requireCommon();
  const YAMLException2 = requireException();
  const DEFAULT_SCHEMA2 = require_default();
  const _toString = Object.prototype.toString;
  const _hasOwnProperty = Object.prototype.hasOwnProperty;
  const CHAR_BOM = 65279;
  const CHAR_TAB = 9;
  const CHAR_LINE_FEED = 10;
  const CHAR_CARRIAGE_RETURN = 13;
  const CHAR_SPACE = 32;
  const CHAR_EXCLAMATION = 33;
  const CHAR_DOUBLE_QUOTE = 34;
  const CHAR_SHARP = 35;
  const CHAR_PERCENT = 37;
  const CHAR_AMPERSAND = 38;
  const CHAR_SINGLE_QUOTE = 39;
  const CHAR_ASTERISK = 42;
  const CHAR_COMMA = 44;
  const CHAR_MINUS = 45;
  const CHAR_COLON = 58;
  const CHAR_EQUALS = 61;
  const CHAR_GREATER_THAN = 62;
  const CHAR_QUESTION = 63;
  const CHAR_COMMERCIAL_AT = 64;
  const CHAR_LEFT_SQUARE_BRACKET = 91;
  const CHAR_RIGHT_SQUARE_BRACKET = 93;
  const CHAR_GRAVE_ACCENT = 96;
  const CHAR_LEFT_CURLY_BRACKET = 123;
  const CHAR_VERTICAL_LINE = 124;
  const CHAR_RIGHT_CURLY_BRACKET = 125;
  const ESCAPE_SEQUENCES = {};
  ESCAPE_SEQUENCES[0] = "\\0";
  ESCAPE_SEQUENCES[7] = "\\a";
  ESCAPE_SEQUENCES[8] = "\\b";
  ESCAPE_SEQUENCES[9] = "\\t";
  ESCAPE_SEQUENCES[10] = "\\n";
  ESCAPE_SEQUENCES[11] = "\\v";
  ESCAPE_SEQUENCES[12] = "\\f";
  ESCAPE_SEQUENCES[13] = "\\r";
  ESCAPE_SEQUENCES[27] = "\\e";
  ESCAPE_SEQUENCES[34] = '\\"';
  ESCAPE_SEQUENCES[92] = "\\\\";
  ESCAPE_SEQUENCES[133] = "\\N";
  ESCAPE_SEQUENCES[160] = "\\_";
  ESCAPE_SEQUENCES[8232] = "\\L";
  ESCAPE_SEQUENCES[8233] = "\\P";
  const DEPRECATED_BOOLEANS_SYNTAX = [
    "y",
    "Y",
    "yes",
    "Yes",
    "YES",
    "on",
    "On",
    "ON",
    "n",
    "N",
    "no",
    "No",
    "NO",
    "off",
    "Off",
    "OFF"
  ];
  const DEPRECATED_BASE60_SYNTAX = /^[-+]?[0-9_]+(?::[0-9_]+)+(?:\.[0-9_]*)?$/;
  function compileStyleMap(schema2, map2) {
    if (map2 === null)
      return {};
    const result = {};
    const keys = Object.keys(map2);
    for (let index = 0, length = keys.length; index < length; index += 1) {
      let tag = keys[index];
      let style = String(map2[tag]);
      if (tag.slice(0, 2) === "!!") {
        tag = "tag:yaml.org,2002:" + tag.slice(2);
      }
      const type2 = schema2.compiledTypeMap["fallback"][tag];
      if (type2 && _hasOwnProperty.call(type2.styleAliases, style)) {
        style = type2.styleAliases[style];
      }
      result[tag] = style;
    }
    return result;
  }
  function encodeHex(character) {
    let handle2;
    let length;
    const string = character.toString(16).toUpperCase();
    if (character <= 255) {
      handle2 = "x";
      length = 2;
    } else if (character <= 65535) {
      handle2 = "u";
      length = 4;
    } else if (character <= 4294967295) {
      handle2 = "U";
      length = 8;
    } else {
      throw new YAMLException2("code point within a string may not be greater than 0xFFFFFFFF");
    }
    return "\\" + handle2 + common2.repeat("0", length - string.length) + string;
  }
  const QUOTING_TYPE_SINGLE = 1;
  const QUOTING_TYPE_DOUBLE = 2;
  function State(options) {
    this.schema = options["schema"] || DEFAULT_SCHEMA2;
    this.indent = Math.max(1, options["indent"] || 2);
    this.noArrayIndent = options["noArrayIndent"] || false;
    this.skipInvalid = options["skipInvalid"] || false;
    this.flowLevel = common2.isNothing(options["flowLevel"]) ? -1 : options["flowLevel"];
    this.styleMap = compileStyleMap(this.schema, options["styles"] || null);
    this.sortKeys = options["sortKeys"] || false;
    this.lineWidth = options["lineWidth"] || 80;
    this.noRefs = options["noRefs"] || false;
    this.noCompatMode = options["noCompatMode"] || false;
    this.condenseFlow = options["condenseFlow"] || false;
    this.quotingType = options["quotingType"] === '"' ? QUOTING_TYPE_DOUBLE : QUOTING_TYPE_SINGLE;
    this.forceQuotes = options["forceQuotes"] || false;
    this.replacer = typeof options["replacer"] === "function" ? options["replacer"] : null;
    this.implicitTypes = this.schema.compiledImplicit;
    this.explicitTypes = this.schema.compiledExplicit;
    this.tag = null;
    this.result = "";
    this.duplicates = [];
    this.usedDuplicates = null;
  }
  function indentString(string, spaces) {
    const ind = common2.repeat(" ", spaces);
    let position = 0;
    let result = "";
    const length = string.length;
    while (position < length) {
      let line;
      const next = string.indexOf("\n", position);
      if (next === -1) {
        line = string.slice(position);
        position = length;
      } else {
        line = string.slice(position, next + 1);
        position = next + 1;
      }
      if (line.length && line !== "\n")
        result += ind;
      result += line;
    }
    return result;
  }
  function generateNextLine(state, level) {
    return "\n" + common2.repeat(" ", state.indent * level);
  }
  function testImplicitResolving(state, str2) {
    for (let index = 0, length = state.implicitTypes.length; index < length; index += 1) {
      const type2 = state.implicitTypes[index];
      if (type2.resolve(str2)) {
        return true;
      }
    }
    return false;
  }
  function isWhitespace(c) {
    return c === CHAR_SPACE || c === CHAR_TAB;
  }
  function isPrintable(c) {
    return c >= 32 && c <= 126 || c >= 161 && c <= 55295 && c !== 8232 && c !== 8233 || c >= 57344 && c <= 65533 && c !== CHAR_BOM || c >= 65536 && c <= 1114111;
  }
  function isNsCharOrWhitespace(c) {
    return isPrintable(c) && c !== CHAR_BOM && // - b-char
    c !== CHAR_CARRIAGE_RETURN && c !== CHAR_LINE_FEED;
  }
  function isPlainSafe(c, prev, inblock) {
    const cIsNsCharOrWhitespace = isNsCharOrWhitespace(c);
    const cIsNsChar = cIsNsCharOrWhitespace && !isWhitespace(c);
    return (
      // ns-plain-safe
      (inblock ? cIsNsCharOrWhitespace : cIsNsCharOrWhitespace && // - c-flow-indicator
      c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET) && // ns-plain-char
      c !== CHAR_SHARP && // false on '#'
      !(prev === CHAR_COLON && !cIsNsChar) || // false on ': '
      isNsCharOrWhitespace(prev) && !isWhitespace(prev) && c === CHAR_SHARP || // change to true on '[^ ]#'
      prev === CHAR_COLON && cIsNsChar
    );
  }
  function isPlainSafeFirst(c) {
    return isPrintable(c) && c !== CHAR_BOM && !isWhitespace(c) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    c !== CHAR_MINUS && c !== CHAR_QUESTION && c !== CHAR_COLON && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    c !== CHAR_SHARP && c !== CHAR_AMPERSAND && c !== CHAR_ASTERISK && c !== CHAR_EXCLAMATION && c !== CHAR_VERTICAL_LINE && c !== CHAR_EQUALS && c !== CHAR_GREATER_THAN && c !== CHAR_SINGLE_QUOTE && c !== CHAR_DOUBLE_QUOTE && // | “%” | “@” | “`”)
    c !== CHAR_PERCENT && c !== CHAR_COMMERCIAL_AT && c !== CHAR_GRAVE_ACCENT;
  }
  function isPlainSafeLast(c) {
    return !isWhitespace(c) && c !== CHAR_COLON;
  }
  function codePointAt(string, pos) {
    const first = string.charCodeAt(pos);
    let second;
    if (first >= 55296 && first <= 56319 && pos + 1 < string.length) {
      second = string.charCodeAt(pos + 1);
      if (second >= 56320 && second <= 57343) {
        return (first - 55296) * 1024 + second - 56320 + 65536;
      }
    }
    return first;
  }
  function needIndentIndicator(string) {
    const leadingSpaceRe = /^\n* /;
    return leadingSpaceRe.test(string);
  }
  const STYLE_PLAIN = 1;
  const STYLE_SINGLE = 2;
  const STYLE_LITERAL = 3;
  const STYLE_FOLDED = 4;
  const STYLE_DOUBLE = 5;
  function chooseScalarStyle(string, singleLineOnly, indentPerLevel, lineWidth, testAmbiguousType, quotingType, forceQuotes, inblock) {
    let i;
    let char = 0;
    let prevChar = null;
    let hasLineBreak = false;
    let hasFoldableLine = false;
    const shouldTrackWidth = lineWidth !== -1;
    let previousLineBreak = -1;
    let plain = isPlainSafeFirst(codePointAt(string, 0)) && isPlainSafeLast(codePointAt(string, string.length - 1));
    if (singleLineOnly || forceQuotes) {
      for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
        char = codePointAt(string, i);
        if (!isPrintable(char)) {
          return STYLE_DOUBLE;
        }
        plain = plain && isPlainSafe(char, prevChar, inblock);
        prevChar = char;
      }
    } else {
      for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
        char = codePointAt(string, i);
        if (char === CHAR_LINE_FEED) {
          hasLineBreak = true;
          if (shouldTrackWidth) {
            hasFoldableLine = hasFoldableLine || // Foldable line = too long, and not more-indented.
            i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
            previousLineBreak = i;
          }
        } else if (!isPrintable(char)) {
          return STYLE_DOUBLE;
        }
        plain = plain && isPlainSafe(char, prevChar, inblock);
        prevChar = char;
      }
      hasFoldableLine = hasFoldableLine || shouldTrackWidth && (i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ");
    }
    if (!hasLineBreak && !hasFoldableLine) {
      if (plain && !forceQuotes && !testAmbiguousType(string)) {
        return STYLE_PLAIN;
      }
      return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
    }
    if (indentPerLevel > 9 && needIndentIndicator(string)) {
      return STYLE_DOUBLE;
    }
    if (!forceQuotes) {
      return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
    }
    return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
  }
  function writeScalar(state, string, level, iskey, inblock) {
    state.dump = function() {
      if (string.length === 0) {
        return state.quotingType === QUOTING_TYPE_DOUBLE ? '""' : "''";
      }
      if (!state.noCompatMode) {
        if (DEPRECATED_BOOLEANS_SYNTAX.indexOf(string) !== -1 || DEPRECATED_BASE60_SYNTAX.test(string)) {
          return state.quotingType === QUOTING_TYPE_DOUBLE ? '"' + string + '"' : "'" + string + "'";
        }
      }
      const indent = state.indent * Math.max(1, level);
      const lineWidth = state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent);
      const singleLineOnly = iskey || // No block styles in flow mode.
      state.flowLevel > -1 && level >= state.flowLevel;
      function testAmbiguity(string2) {
        return testImplicitResolving(state, string2);
      }
      switch (chooseScalarStyle(
        string,
        singleLineOnly,
        state.indent,
        lineWidth,
        testAmbiguity,
        state.quotingType,
        state.forceQuotes && !iskey,
        inblock
      )) {
        case STYLE_PLAIN:
          return string;
        case STYLE_SINGLE:
          return "'" + string.replace(/'/g, "''") + "'";
        case STYLE_LITERAL:
          return "|" + blockHeader(string, state.indent) + dropEndingNewline(indentString(string, indent));
        case STYLE_FOLDED:
          return ">" + blockHeader(string, state.indent) + dropEndingNewline(indentString(foldString(string, lineWidth), indent));
        case STYLE_DOUBLE:
          return '"' + escapeString(string) + '"';
        default:
          throw new YAMLException2("impossible error: invalid scalar style");
      }
    }();
  }
  function blockHeader(string, indentPerLevel) {
    const indentIndicator = needIndentIndicator(string) ? String(indentPerLevel) : "";
    const clip = string[string.length - 1] === "\n";
    const keep = clip && (string[string.length - 2] === "\n" || string === "\n");
    const chomp = keep ? "+" : clip ? "" : "-";
    return indentIndicator + chomp + "\n";
  }
  function dropEndingNewline(string) {
    return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
  }
  function foldString(string, width) {
    const lineRe = /(\n+)([^\n]*)/g;
    let result = function() {
      let nextLF = string.indexOf("\n");
      nextLF = nextLF !== -1 ? nextLF : string.length;
      lineRe.lastIndex = nextLF;
      return foldLine(string.slice(0, nextLF), width);
    }();
    let prevMoreIndented = string[0] === "\n" || string[0] === " ";
    let moreIndented;
    let match;
    while (match = lineRe.exec(string)) {
      const prefix = match[1];
      const line = match[2];
      moreIndented = line[0] === " ";
      result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
      prevMoreIndented = moreIndented;
    }
    return result;
  }
  function foldLine(line, width) {
    if (line === "" || line[0] === " ")
      return line;
    const breakRe = / [^ ]/g;
    let match;
    let start = 0;
    let end;
    let curr = 0;
    let next = 0;
    let result = "";
    while (match = breakRe.exec(line)) {
      next = match.index;
      if (next - start > width) {
        end = curr > start ? curr : next;
        result += "\n" + line.slice(start, end);
        start = end + 1;
      }
      curr = next;
    }
    result += "\n";
    if (line.length - start > width && curr > start) {
      result += line.slice(start, curr) + "\n" + line.slice(curr + 1);
    } else {
      result += line.slice(start);
    }
    return result.slice(1);
  }
  function escapeString(string) {
    let result = "";
    let char = 0;
    for (let i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      const escapeSeq = ESCAPE_SEQUENCES[char];
      if (!escapeSeq && isPrintable(char)) {
        result += string[i];
        if (char >= 65536)
          result += string[i + 1];
      } else {
        result += escapeSeq || encodeHex(char);
      }
    }
    return result;
  }
  function writeFlowSequence(state, level, object) {
    let _result = "";
    const _tag = state.tag;
    for (let index = 0, length = object.length; index < length; index += 1) {
      let value = object[index];
      if (state.replacer) {
        value = state.replacer.call(object, String(index), value);
      }
      if (writeNode(state, level, value, false, false) || typeof value === "undefined" && writeNode(state, level, null, false, false)) {
        if (_result !== "")
          _result += "," + (!state.condenseFlow ? " " : "");
        _result += state.dump;
      }
    }
    state.tag = _tag;
    state.dump = "[" + _result + "]";
  }
  function writeBlockSequence(state, level, object, compact) {
    let _result = "";
    const _tag = state.tag;
    for (let index = 0, length = object.length; index < length; index += 1) {
      let value = object[index];
      if (state.replacer) {
        value = state.replacer.call(object, String(index), value);
      }
      if (writeNode(state, level + 1, value, true, true, false, true) || typeof value === "undefined" && writeNode(state, level + 1, null, true, true, false, true)) {
        if (!compact || _result !== "") {
          _result += generateNextLine(state, level);
        }
        if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
          _result += "-";
        } else {
          _result += "- ";
        }
        _result += state.dump;
      }
    }
    state.tag = _tag;
    state.dump = _result || "[]";
  }
  function writeFlowMapping(state, level, object) {
    let _result = "";
    const _tag = state.tag;
    const objectKeyList = Object.keys(object);
    for (let index = 0, length = objectKeyList.length; index < length; index += 1) {
      let pairBuffer = "";
      if (_result !== "")
        pairBuffer += ", ";
      if (state.condenseFlow)
        pairBuffer += '"';
      const objectKey = objectKeyList[index];
      let objectValue = object[objectKey];
      if (state.replacer) {
        objectValue = state.replacer.call(object, objectKey, objectValue);
      }
      if (!writeNode(state, level, objectKey, false, false)) {
        continue;
      }
      if (state.dump.length > 1024)
        pairBuffer += "? ";
      pairBuffer += state.dump + (state.condenseFlow ? '"' : "") + ":" + (state.condenseFlow ? "" : " ");
      if (!writeNode(state, level, objectValue, false, false)) {
        continue;
      }
      pairBuffer += state.dump;
      _result += pairBuffer;
    }
    state.tag = _tag;
    state.dump = "{" + _result + "}";
  }
  function writeBlockMapping(state, level, object, compact) {
    let _result = "";
    const _tag = state.tag;
    const objectKeyList = Object.keys(object);
    if (state.sortKeys === true) {
      objectKeyList.sort();
    } else if (typeof state.sortKeys === "function") {
      objectKeyList.sort(state.sortKeys);
    } else if (state.sortKeys) {
      throw new YAMLException2("sortKeys must be a boolean or a function");
    }
    for (let index = 0, length = objectKeyList.length; index < length; index += 1) {
      let pairBuffer = "";
      if (!compact || _result !== "") {
        pairBuffer += generateNextLine(state, level);
      }
      const objectKey = objectKeyList[index];
      let objectValue = object[objectKey];
      if (state.replacer) {
        objectValue = state.replacer.call(object, objectKey, objectValue);
      }
      if (!writeNode(state, level + 1, objectKey, true, true, true)) {
        continue;
      }
      const explicitPair = state.tag !== null && state.tag !== "?" || state.dump && state.dump.length > 1024;
      if (explicitPair) {
        if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
          pairBuffer += "?";
        } else {
          pairBuffer += "? ";
        }
      }
      pairBuffer += state.dump;
      if (explicitPair) {
        pairBuffer += generateNextLine(state, level);
      }
      if (!writeNode(state, level + 1, objectValue, true, explicitPair)) {
        continue;
      }
      if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
        pairBuffer += ":";
      } else {
        pairBuffer += ": ";
      }
      pairBuffer += state.dump;
      _result += pairBuffer;
    }
    state.tag = _tag;
    state.dump = _result || "{}";
  }
  function detectType(state, object, explicit) {
    const typeList = explicit ? state.explicitTypes : state.implicitTypes;
    for (let index = 0, length = typeList.length; index < length; index += 1) {
      const type2 = typeList[index];
      if ((type2.instanceOf || type2.predicate) && (!type2.instanceOf || typeof object === "object" && object instanceof type2.instanceOf) && (!type2.predicate || type2.predicate(object))) {
        if (explicit) {
          if (type2.multi && type2.representName) {
            state.tag = type2.representName(object);
          } else {
            state.tag = type2.tag;
          }
        } else {
          state.tag = "?";
        }
        if (type2.represent) {
          const style = state.styleMap[type2.tag] || type2.defaultStyle;
          let _result;
          if (_toString.call(type2.represent) === "[object Function]") {
            _result = type2.represent(object, style);
          } else if (_hasOwnProperty.call(type2.represent, style)) {
            _result = type2.represent[style](object, style);
          } else {
            throw new YAMLException2("!<" + type2.tag + '> tag resolver accepts not "' + style + '" style');
          }
          state.dump = _result;
        }
        return true;
      }
    }
    return false;
  }
  function writeNode(state, level, object, block, compact, iskey, isblockseq) {
    state.tag = null;
    state.dump = object;
    if (!detectType(state, object, false)) {
      detectType(state, object, true);
    }
    const type2 = _toString.call(state.dump);
    const inblock = block;
    if (block) {
      block = state.flowLevel < 0 || state.flowLevel > level;
    }
    const objectOrArray = type2 === "[object Object]" || type2 === "[object Array]";
    let duplicateIndex;
    let duplicate;
    if (objectOrArray) {
      duplicateIndex = state.duplicates.indexOf(object);
      duplicate = duplicateIndex !== -1;
    }
    if (state.tag !== null && state.tag !== "?" || duplicate || state.indent !== 2 && level > 0) {
      compact = false;
    }
    if (duplicate && state.usedDuplicates[duplicateIndex]) {
      state.dump = "*ref_" + duplicateIndex;
    } else {
      if (objectOrArray && duplicate && !state.usedDuplicates[duplicateIndex]) {
        state.usedDuplicates[duplicateIndex] = true;
      }
      if (type2 === "[object Object]") {
        if (block && Object.keys(state.dump).length !== 0) {
          writeBlockMapping(state, level, state.dump, compact);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + state.dump;
          }
        } else {
          writeFlowMapping(state, level, state.dump);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + " " + state.dump;
          }
        }
      } else if (type2 === "[object Array]") {
        if (block && state.dump.length !== 0) {
          if (state.noArrayIndent && !isblockseq && level > 0) {
            writeBlockSequence(state, level - 1, state.dump, compact);
          } else {
            writeBlockSequence(state, level, state.dump, compact);
          }
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + state.dump;
          }
        } else {
          writeFlowSequence(state, level, state.dump);
          if (duplicate) {
            state.dump = "&ref_" + duplicateIndex + " " + state.dump;
          }
        }
      } else if (type2 === "[object String]") {
        if (state.tag !== "?") {
          writeScalar(state, state.dump, level, iskey, inblock);
        }
      } else if (type2 === "[object Undefined]") {
        return false;
      } else {
        if (state.skipInvalid)
          return false;
        throw new YAMLException2("unacceptable kind of an object to dump " + type2);
      }
      if (state.tag !== null && state.tag !== "?") {
        let tagStr = encodeURI(
          state.tag[0] === "!" ? state.tag.slice(1) : state.tag
        ).replace(/!/g, "%21");
        if (state.tag[0] === "!") {
          tagStr = "!" + tagStr;
        } else if (tagStr.slice(0, 18) === "tag:yaml.org,2002:") {
          tagStr = "!!" + tagStr.slice(18);
        } else {
          tagStr = "!<" + tagStr + ">";
        }
        state.dump = tagStr + " " + state.dump;
      }
    }
    return true;
  }
  function getDuplicateReferences(object, state) {
    const objects = [];
    const duplicatesIndexes = [];
    inspectNode(object, objects, duplicatesIndexes);
    const length = duplicatesIndexes.length;
    for (let index = 0; index < length; index += 1) {
      state.duplicates.push(objects[duplicatesIndexes[index]]);
    }
    state.usedDuplicates = new Array(length);
  }
  function inspectNode(object, objects, duplicatesIndexes) {
    if (object !== null && typeof object === "object") {
      const index = objects.indexOf(object);
      if (index !== -1) {
        if (duplicatesIndexes.indexOf(index) === -1) {
          duplicatesIndexes.push(index);
        }
      } else {
        objects.push(object);
        if (Array.isArray(object)) {
          for (let i = 0, length = object.length; i < length; i += 1) {
            inspectNode(object[i], objects, duplicatesIndexes);
          }
        } else {
          const objectKeyList = Object.keys(object);
          for (let i = 0, length = objectKeyList.length; i < length; i += 1) {
            inspectNode(object[objectKeyList[i]], objects, duplicatesIndexes);
          }
        }
      }
    }
  }
  function dump2(input, options) {
    options = options || {};
    const state = new State(options);
    if (!state.noRefs)
      getDuplicateReferences(input, state);
    let value = input;
    if (state.replacer) {
      value = state.replacer.call({ "": value }, "", value);
    }
    if (writeNode(state, 0, value, true, true))
      return state.dump + "\n";
    return "";
  }
  dumper.dump = dump2;
  return dumper;
}
var hasRequiredJsYaml;
function requireJsYaml() {
  if (hasRequiredJsYaml)
    return jsYaml;
  hasRequiredJsYaml = 1;
  const loader2 = requireLoader();
  const dumper2 = requireDumper();
  function renamed(from, to) {
    return function() {
      throw new Error("Function yaml." + from + " is removed in js-yaml 4. Use yaml." + to + " instead, which is now safe by default.");
    };
  }
  jsYaml.Type = requireType();
  jsYaml.Schema = requireSchema();
  jsYaml.FAILSAFE_SCHEMA = requireFailsafe();
  jsYaml.JSON_SCHEMA = requireJson();
  jsYaml.CORE_SCHEMA = requireCore();
  jsYaml.DEFAULT_SCHEMA = require_default();
  jsYaml.load = loader2.load;
  jsYaml.loadAll = loader2.loadAll;
  jsYaml.dump = dumper2.dump;
  jsYaml.YAMLException = requireException();
  jsYaml.types = {
    binary: requireBinary(),
    float: requireFloat(),
    map: requireMap(),
    null: require_null(),
    pairs: requirePairs(),
    set: requireSet(),
    timestamp: requireTimestamp(),
    bool: requireBool(),
    int: requireInt(),
    merge: requireMerge(),
    omap: requireOmap(),
    seq: requireSeq(),
    str: requireStr()
  };
  jsYaml.safeLoad = renamed("safeLoad", "load");
  jsYaml.safeLoadAll = renamed("safeLoadAll", "loadAll");
  jsYaml.safeDump = renamed("safeDump", "dump");
  return jsYaml;
}
var jsYamlExports = requireJsYaml();
var yaml = /* @__PURE__ */ getDefaultExportFromCjs(jsYamlExports);
var {
  Type,
  Schema,
  FAILSAFE_SCHEMA,
  JSON_SCHEMA,
  CORE_SCHEMA,
  DEFAULT_SCHEMA,
  load,
  loadAll,
  dump,
  YAMLException,
  types,
  safeLoad,
  safeLoadAll,
  safeDump
} = yaml;

// packages/core/src/parse.ts
var ANCHOR_RE = /(^|\s)[&*][A-Za-z_][\w-]*\s*(?=:|$|\s)/;
function parseDocument(text, file) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const stripped = line.replace(/#.*$/, "");
    const m = ANCHOR_RE.exec(stripped);
    if (m) {
      findings.push({
        code: "parse/anchor",
        level: "L0",
        severity: "error",
        message: `\u7981\u6B62 YAML \u951A\u70B9/\u522B\u540D\uFF08\u68C0\u6D4B\u5230 "${m[2] ?? ""}"\uFF09\uFF0C\u8BF7\u663E\u5F0F\u5C55\u5F00`,
        path: `${file}:${i + 1}`,
        fixHint: "\u5220\u9664 &name / *name\uFF0C\u91CD\u590D\u5185\u5BB9\u76F4\u63A5\u5199\u51FA\u6765"
      });
    }
  }
  if (findings.length > 0)
    return { findings };
  let doc;
  try {
    doc = yaml.load(text, { filename: file, schema: yaml.CORE_SCHEMA });
  } catch (e) {
    const err = e;
    findings.push({
      code: "parse/yaml",
      level: "L0",
      severity: "error",
      message: err.message.split("\n")[0] ?? "YAML \u89E3\u6790\u5931\u8D25",
      path: file,
      fixHint: "\u68C0\u67E5\u7F29\u8FDB\u3001\u5192\u53F7\u540E\u7A7A\u683C\u3001\u91CD\u590D\u952E\u3001Tab \u5B57\u7B26"
    });
    return { findings };
  }
  if (doc === null || doc === void 0) {
    findings.push({ code: "parse/empty", level: "L0", severity: "error", message: "\u6587\u6863\u4E3A\u7A7A", path: file });
    return { findings };
  }
  if (typeof doc !== "object" || Array.isArray(doc)) {
    findings.push({ code: "parse/not-object", level: "L0", severity: "error", message: "\u9876\u5C42\u5FC5\u987B\u662F\u6620\u5C04\uFF08mapping\uFF09", path: file });
    return { findings };
  }
  return { doc, findings };
}

// packages/core/src/index.ts
function findRepoRoot(startDir = process.cwd()) {
  let dir = resolve(startDir);
  for (; ; ) {
    if (existsSync(join(dir, "schema", "kernel.schema.json")))
      return dir;
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("\u672A\u627E\u5230\u4ED3\u5E93\u6839\uFF08\u7F3A\u5C11 schema/kernel.schema.json\uFF09");
    }
    dir = parent;
  }
}
function readTextFile(file) {
  return readFileSync(file, "utf8");
}
function sortFindings(findings) {
  const levelRank = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4, L5: 5, L6: 6 };
  return [...findings].sort((a, b) => {
    const la = levelRank[a.level] ?? 9;
    const lb = levelRank[b.level] ?? 9;
    if (la !== lb)
      return la - lb;
    if (a.code !== b.code)
      return a.code < b.code ? -1 : 1;
    const ea = a.elementId ?? "";
    const eb = b.elementId ?? "";
    if (ea !== eb)
      return ea < eb ? -1 : 1;
    const pa = a.path ?? "";
    const pb = b.path ?? "";
    return pa < pb ? -1 : pa > pb ? 1 : 0;
  });
}

// packages/validate/src/index.ts
var import__ = __toESM(require__(), 1);
var import_ajv_formats = __toESM(require_dist(), 1);
import { join as join2 } from "node:path";

// packages/profile/src/index.ts
var C4_CONTAINER = {
  ref: "c4-container@1",
  elements: ["person", "container", "datastore", "queue", "external-system"],
  relations: {
    calls: { from: ["person", "container"], to: ["container", "external-system"] },
    reads: { from: ["container"], to: ["datastore"] },
    writes: { from: ["container"], to: ["datastore", "queue"] },
    publishes: { from: ["container"], to: ["queue"] },
    subscribes: { from: ["container"], to: ["queue"] }
  },
  requiredProps: {
    container: ["tech"],
    datastore: ["tech", "storage_kind"],
    queue: ["tech"]
  },
  propEnums: {
    datastore: { storage_kind: ["rdbms", "kv", "object", "search", "file"] }
  }
};
var DFD = {
  ref: "dfd@1",
  elements: ["external-entity", "process", "data-store"],
  relations: {
    flow: {
      from: ["external-entity", "process", "data-store"],
      to: ["external-entity", "process", "data-store"]
    },
    "bidir-flow": { from: ["process"], to: ["external-entity"] }
  },
  requiredProps: {
    process: ["number"],
    "data-store": ["storage_kind"]
  },
  propEnums: {
    "data-store": { storage_kind: ["rdbms", "kv", "object", "search", "file"] }
  }
};
var ER = {
  ref: "er@1",
  elements: ["entity", "attribute"],
  relations: {
    "has-attr": { from: ["entity"], to: ["attribute"] },
    relates: { from: ["entity"], to: ["entity"] }
  },
  requiredProps: {
    entity: ["pk"],
    attribute: ["parent", "type"]
  },
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      const byId = new Map(ctx.elements.map((e) => [e.id, e]));
      for (const el of ctx.elements) {
        if (el.kind !== "attribute")
          continue;
        const pid = typeof el.props?.parent === "string" ? el.props.parent : "";
        const owner = byId.get(pid);
        if (!owner) {
          out.push({
            code: "er/attribute-parent",
            severity: "error",
            message: `${el.id} \u7684 parent \u672A\u6307\u5411\u672C\u56FE\u5143\u7D20`,
            elementId: el.id,
            fixHint: "\u628A parent \u8BBE\u4E3A entity \u7684 id"
          });
        } else if (owner.kind !== "entity") {
          out.push({
            code: "er/attribute-parent",
            severity: "error",
            message: `${el.id} \u7684 parent \u662F ${owner.kind}\uFF0C\u5FC5\u987B\u662F entity`,
            elementId: el.id,
            fixHint: `\u628A ${el.id}.parent \u6307\u5411 entity\uFF0C\u800C\u4E0D\u662F ${owner.id}`
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const seen = /* @__PURE__ */ new Map();
      for (const el of ctx.elements) {
        if (el.kind !== "attribute")
          continue;
        const pid = String(el.props?.parent ?? "");
        if (!seen.has(pid))
          seen.set(pid, /* @__PURE__ */ new Set());
        if (seen.get(pid).has(el.name)) {
          out.push({
            code: "er/duplicate-attribute",
            severity: "error",
            message: `\u5B9E\u4F53 ${pid} \u4E0B\u5C5E\u6027\u540D\u91CD\u590D\uFF1A${el.name}`,
            elementId: el.id,
            fixHint: "\u540C\u4E00 entity \u4E0B\u5C5E\u6027\u540D\u5FC5\u987B\u552F\u4E00"
          });
        }
        seen.get(pid).add(el.name);
      }
      return out;
    },
    (ctx) => {
      const out = [];
      for (const r of ctx.relations) {
        if (r.kind !== "relates")
          continue;
        const card = r.props?.cardinality;
        if (card?.from === "N" && card?.to === "N" && r.props?.associative !== true) {
          out.push({
            code: "er/cardinality-consistency",
            severity: "warning",
            message: `${r.id} \u662F N:N\uFF0C\u5EFA\u8BAE\u6807\u8BB0 associative: true\uFF08\u5173\u8054\u5B9E\u4F53\uFF09`,
            elementId: r.id,
            fixHint: "\u52A0 props.associative: true\uFF0C\u6216\u62C6\u5206\u4E3A\u5173\u8054\u5B9E\u4F53"
          });
        }
      }
      return out;
    }
  ]
};
var FLOWCHART = {
  ref: "flowchart@1",
  elements: ["start", "end", "process", "decision", "io", "predefined", "subprocess"],
  relations: {
    flow: {
      from: ["start", "process", "decision", "io", "predefined", "subprocess"],
      to: ["end", "process", "decision", "io", "predefined", "subprocess"]
    }
  },
  requiredProps: {
    decision: ["question"],
    predefined: ["ref"],
    subprocess: ["ref"]
  },
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      const starts = ctx.elements.filter((e) => e.kind === "start");
      if (starts.length !== 1) {
        out.push({
          code: "flow/start-count",
          severity: "error",
          message: `start \u5FC5\u987B\u6070\u597D 1 \u4E2A\uFF08\u5F53\u524D ${starts.length}\uFF09`,
          fixHint: "\u4FDD\u7559\u552F\u4E00\u7684\u5165\u53E3\u8282\u70B9"
        });
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const endIds = new Set(ctx.elements.filter((e) => e.kind === "end").map((e) => e.id));
      for (const r of ctx.relations) {
        if (r.kind !== "flow")
          continue;
        const from = r.from.split(":")[0] ?? r.from;
        if (endIds.has(from)) {
          out.push({
            code: "flow/end-outgoing",
            severity: "error",
            message: `${r.id}\uFF1Aend \u8282\u70B9\u4E0D\u80FD\u6709\u51FA\u8FB9`,
            elementId: r.id,
            fixHint: "\u5220\u9664\u8BE5\u51FA\u8FB9\uFF0C\u6216\u628A\u6E90\u8282\u70B9\u6539\u6210 process"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const start = ctx.elements.find((e) => e.kind === "start");
      if (!start)
        return out;
      const adj = /* @__PURE__ */ new Map();
      for (const e of ctx.elements)
        adj.set(e.id, []);
      for (const r of ctx.relations) {
        if (r.kind !== "flow")
          continue;
        const u = r.from.split(":")[0] ?? r.from;
        const v = r.to.split(":")[0] ?? r.to;
        adj.get(u)?.push(v);
      }
      const seen = /* @__PURE__ */ new Set([start.id]);
      const queue = [start.id];
      while (queue.length > 0) {
        const u = queue.shift();
        for (const v of adj.get(u) ?? []) {
          if (!seen.has(v)) {
            seen.add(v);
            queue.push(v);
          }
        }
      }
      for (const e of ctx.elements) {
        if (!seen.has(e.id)) {
          out.push({
            code: "flow/unreachable",
            severity: "error",
            message: `${e.id} \u4ECE start \u4E0D\u53EF\u8FBE`,
            elementId: e.id,
            fixHint: "\u8865\u4E00\u6761\u4ECE\u53EF\u8FBE\u8282\u70B9\u51FA\u53D1\u7684 flow"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const decisions = ctx.elements.filter((e) => e.kind === "decision");
      for (const d of decisions) {
        const outs = ctx.relations.filter(
          (r) => r.kind === "flow" && (r.from.split(":")[0] ?? r.from) === d.id
        );
        if (outs.length < 2) {
          out.push({
            code: "flow/decision-branches",
            severity: "error",
            message: `${d.id}\uFF08decision\uFF09\u81F3\u5C11\u9700\u8981 2 \u6761\u51FA\u8FB9\uFF08\u5F53\u524D ${outs.length}\uFF09`,
            elementId: d.id,
            fixHint: "\u8865\u4E0A'\u662F/\u5426'\u4E24\u6761\u5206\u652F"
          });
        }
        for (const r of outs) {
          const label = r.props?.label;
          if (typeof label !== "string" || label.trim() === "") {
            out.push({
              code: "flow/decision-label",
              severity: "error",
              message: `${r.id}\uFF1Adecision \u7684\u51FA\u8FB9\u5FC5\u987B\u6807\u6CE8\u5206\u652F\u6761\u4EF6\uFF08props.label\uFF09`,
              elementId: r.id,
              fixHint: "\u52A0 props: { label: \u662F } / { label: \u5426 }"
            });
          }
        }
      }
      return out;
    }
  ]
};
var C4_CONTEXT = {
  ref: "c4-context@1",
  elements: ["person", "software-system", "external-system"],
  relations: {
    uses: {
      from: ["person", "software-system", "external-system"],
      to: ["software-system", "external-system"]
    }
  },
  requiredProps: { "software-system": ["scope"] },
  propEnums: { "software-system": { scope: ["in"] } },
  rules: [
    (ctx) => {
      const out = [];
      const systems = ctx.elements.filter((e) => e.kind === "software-system");
      if (systems.length !== 1) {
        out.push({
          code: "context/system-count",
          severity: "error",
          message: `software-system \u5FC5\u987B\u6070\u597D 1 \u4E2A\uFF08\u5F53\u524D ${systems.length}\uFF09`,
          fixHint: "\u4E0A\u4E0B\u6587\u56FE\u53EA\u63CF\u8FF0\u4E00\u4E2A\u7CFB\u7EDF\u8FB9\u754C"
        });
      }
      return out;
    },
    (ctx) => {
      const out = [];
      for (const el of ctx.elements) {
        if (el.kind !== "external-system")
          continue;
        const used = ctx.relations.some(
          (r) => (r.from.split(":")[0] ?? r.from) === el.id || (r.to.split(":")[0] ?? r.to) === el.id
        );
        if (!used) {
          out.push({
            code: "context/external-unreferenced",
            severity: "warning",
            message: `${el.id} \u662F\u5916\u90E8\u7CFB\u7EDF\uFF0C\u4F46\u6CA1\u6709\u4EFB\u4F55\u5173\u7CFB`,
            elementId: el.id,
            fixHint: "\u8865\u4E00\u6761 uses\uFF0C\u6216\u5220\u9664\u8BE5\u5916\u90E8\u7CFB\u7EDF"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      for (const el of ctx.elements) {
        if (el.kind === "software-system" && el.tech) {
          out.push({
            code: "context/no-tech",
            severity: "warning",
            message: `${el.id} \u662F\u4E0A\u4E0B\u6587\u7EA7\u7CFB\u7EDF\uFF0C\u4E0D\u5E94\u6807\u6CE8\u6280\u672F\u6808\uFF08tech\uFF09`,
            elementId: el.id,
            fixHint: "\u628A\u6280\u672F\u7EC6\u8282\u79FB\u5230 c4-container \u56FE"
          });
        }
      }
      return out;
    }
  ]
};
var DEPLOYMENT = {
  ref: "deployment@1",
  elements: ["node", "artifact", "datastore", "external-system"],
  relations: {
    communicates: { from: ["node"], to: ["node"] },
    calls: { from: ["artifact"], to: ["artifact"] }
  },
  requiredProps: {
    node: ["env"],
    artifact: ["parent", "tech"],
    datastore: ["parent", "storage_kind"]
  },
  propEnums: { node: { env: ["dev", "stage", "prod"] } },
  rules: [
    (ctx) => {
      const out = [];
      const nodes = new Map(
        ctx.elements.filter((e) => e.kind === "node").map((e) => [e.id, e])
      );
      for (const el of ctx.elements) {
        if (el.kind !== "artifact" && el.kind !== "datastore")
          continue;
        const parent = el.parent ?? el.props?.parent;
        if (parent && !nodes.has(parent)) {
          out.push({
            code: "deploy/parent",
            severity: "error",
            message: `${el.id} \u7684 parent "${parent}" \u4E0D\u662F\u672C\u56FE\u7684 node`,
            elementId: el.id,
            fixHint: "\u628A parent \u6307\u5411 node \u7684 id"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const envOf = /* @__PURE__ */ new Map();
      for (const el of ctx.elements) {
        if (el.kind !== "node")
          continue;
        envOf.set(el.id, String(el.props?.env ?? ""));
      }
      const parentOf = /* @__PURE__ */ new Map();
      for (const el of ctx.elements) {
        const p = el.parent ?? el.props?.parent;
        if (p)
          parentOf.set(el.id, p);
      }
      for (const r of ctx.relations) {
        if (r.kind !== "calls")
          continue;
        const from = parentOf.get(r.from.split(":")[0] ?? r.from);
        const to = parentOf.get(r.to.split(":")[0] ?? r.to);
        if (!from || !to)
          continue;
        const a = envOf.get(from);
        const b = envOf.get(to);
        if (a && b && a !== b) {
          out.push({
            code: "deploy/cross-env",
            severity: "warning",
            message: `${r.id} \u8DE8\u73AF\u5883\u76F4\u8FDE\uFF08${a} \u2192 ${b}\uFF09\uFF0C\u901A\u5E38\u5E94\u7ECF\u8FC7\u7F51\u5173`,
            elementId: r.id,
            fixHint: "\u6539\u4E3A\u7ECF\u7F51\u5173/\u53CD\u5411\u4EE3\u7406\uFF0C\u6216\u6807\u6CE8\u4E3A\u53D7\u63A7\u94FE\u8DEF"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const hasChild = /* @__PURE__ */ new Set();
      for (const el of ctx.elements) {
        const p = el.parent ?? el.props?.parent;
        if (p)
          hasChild.add(p);
      }
      for (const el of ctx.elements) {
        if (el.kind === "node" && !hasChild.has(el.id)) {
          out.push({
            code: "deploy/empty-node",
            severity: "warning",
            message: `${el.id} \u8282\u70B9\u4E0B\u6CA1\u6709 artifact/datastore`,
            elementId: el.id,
            fixHint: "\u8865\u5236\u54C1\u843D\u4F4D\uFF0C\u6216\u5220\u9664\u7A7A\u8282\u70B9"
          });
        }
      }
      return out;
    }
  ]
};
function findCycle(edges) {
  const adj = /* @__PURE__ */ new Map();
  const nodes = /* @__PURE__ */ new Set();
  for (const e of edges) {
    nodes.add(e.from);
    nodes.add(e.to);
    if (!adj.has(e.from))
      adj.set(e.from, []);
    adj.get(e.from).push(e.to);
  }
  const color = /* @__PURE__ */ new Map();
  for (const n of nodes)
    color.set(n, 0);
  const stack = [];
  const dfs = (u) => {
    color.set(u, 1);
    stack.push(u);
    for (const v of adj.get(u) ?? []) {
      if (color.get(v) === 1) {
        const i = stack.indexOf(v);
        return stack.slice(i).concat(v);
      }
      if (color.get(v) === 0) {
        const found = dfs(v);
        if (found)
          return found;
      }
    }
    stack.pop();
    color.set(u, 2);
    return null;
  };
  for (const n of nodes) {
    if (color.get(n) === 0) {
      const found = dfs(n);
      if (found)
        return found;
    }
  }
  return null;
}
var C4_COMPONENT = {
  ref: "c4-component@1",
  elements: ["component", "interface", "container-ref"],
  relations: {
    calls: { from: ["component"], to: ["component", "interface", "container-ref"] },
    implements: { from: ["component"], to: ["interface"] },
    "depends-on": {
      from: ["component", "interface", "container-ref"],
      to: ["component", "interface", "container-ref"]
    }
  },
  requiredProps: { component: ["parent"], "container-ref": ["ref"] },
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      const cycle = findCycle(
        ctx.relations.filter((r) => r.kind === "depends-on").map((r) => ({ from: r.from.split(":")[0] ?? r.from, to: r.to.split(":")[0] ?? r.to }))
      );
      if (cycle) {
        out.push({
          code: "component/cycle",
          severity: "error",
          message: `depends-on \u5B58\u5728\u73AF\uFF1A${cycle.join(" \u2192 ")}`,
          fixHint: "\u62C6\u6389\u73AF\u4E0A\u7684\u5F31\u4F9D\u8D56\uFF0C\u6216\u6539\u7528\u63A5\u53E3\u5012\u7F6E"
        });
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const hit = /* @__PURE__ */ new Set();
      for (const r of ctx.relations) {
        hit.add(r.from.split(":")[0] ?? r.from);
        hit.add(r.to.split(":")[0] ?? r.to);
      }
      for (const el of ctx.elements) {
        if (el.kind === "component" && !hit.has(el.id)) {
          out.push({
            code: "component/orphan",
            severity: "warning",
            message: `${el.id} \u7EC4\u4EF6\u6CA1\u6709\u4EFB\u4F55\u5173\u7CFB`,
            elementId: el.id,
            fixHint: "\u8865\u4E0A\u8C03\u7528/\u5B9E\u73B0\u5173\u7CFB\uFF0C\u6216\u5220\u9664\u8BE5\u7EC4\u4EF6"
          });
        }
      }
      return out;
    }
  ]
};
var GRAPH = {
  ref: "graph@1",
  elements: ["module", "package", "file", "function", "external"],
  relations: {
    imports: {
      from: ["module", "package", "file", "function"],
      to: ["module", "package", "file", "function", "external"]
    },
    calls: {
      from: ["module", "package", "file", "function"],
      to: ["module", "package", "file", "function", "external"]
    },
    "depends-on": {
      from: ["module", "package", "file", "function"],
      to: ["module", "package", "file", "function", "external"]
    }
  },
  requiredProps: {
    module: ["path"],
    package: ["path"],
    file: ["path"],
    function: ["path"],
    external: ["name"]
  },
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      if (ctx.doc["x-allow-cycles"] === true)
        return out;
      const cycle = findCycle(
        ctx.relations.filter((r) => r.kind === "imports").map((r) => ({ from: r.from.split(":")[0] ?? r.from, to: r.to.split(":")[0] ?? r.to }))
      );
      if (cycle) {
        out.push({
          code: "graph/cycle",
          severity: "warning",
          message: `imports \u5B58\u5728\u73AF\uFF1A${cycle.join(" \u2192 ")}`,
          fixHint: "\u62C6\u73AF\uFF0C\u6216\u5728\u6587\u6863\u6839\u90E8\u58F0\u660E x-allow-cycles: true"
        });
      }
      return out;
    }
  ]
};
var SEQUENCE = {
  ref: "sequence@1",
  elements: ["actor", "participant"],
  relations: {
    message: {
      from: ["actor", "participant"],
      to: ["actor", "participant"]
    },
    return: {
      from: ["actor", "participant"],
      to: ["actor", "participant"]
    }
  },
  requiredProps: {},
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      const partIds = new Set(
        ctx.elements.filter((e) => e.kind === "actor" || e.kind === "participant").map((e) => e.id)
      );
      for (const r of ctx.relations) {
        const from = r.from.split(":")[0] ?? r.from;
        const to = r.to.split(":")[0] ?? r.to;
        if (!partIds.has(from) || !partIds.has(to)) {
          out.push({
            code: "seq/endpoint",
            severity: "error",
            message: `${r.id} \u7684\u7AEF\u70B9\u5FC5\u987B\u662F actor/participant\uFF08${from} \u2192 ${to}\uFF09`,
            elementId: r.id,
            fixHint: "\u8865\u4E0A\u53C2\u4E0E\u8005\u5143\u7D20\uFF0C\u6216\u4FEE\u6B63\u7AEF\u70B9 id"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const msgIndex = /* @__PURE__ */ new Map();
      ctx.relations.forEach((r, i) => {
        if (r.kind === "message")
          msgIndex.set(r.id, i);
      });
      const paired = /* @__PURE__ */ new Set();
      ctx.relations.forEach((r, i) => {
        if (r.kind !== "return")
          return;
        const replyTo = typeof r.props?.reply_to === "string" ? r.props.reply_to : "";
        if (!replyTo) {
          out.push({
            code: "seq/order",
            severity: "error",
            message: `${r.id}\uFF1Areturn \u5FC5\u987B\u7528 props.reply_to \u6307\u5411\u914D\u5BF9\u7684\u6D88\u606F`,
            elementId: r.id,
            fixHint: "\u52A0 props: { reply_to: r.<sync \u6D88\u606F id> }"
          });
          return;
        }
        const idx = msgIndex.get(replyTo);
        if (idx === void 0) {
          out.push({
            code: "seq/order",
            severity: "error",
            message: `${r.id}\uFF1Areply_to "${replyTo}" \u4E0D\u662F\u672C\u56FE\u7684 message`,
            elementId: r.id
          });
          return;
        }
        if (idx > i) {
          out.push({
            code: "seq/order",
            severity: "error",
            message: `${r.id}\uFF1Areturn \u51FA\u73B0\u5728\u914D\u5BF9\u6D88\u606F\u4E4B\u524D\uFF08\u987A\u5E8F\u4E0D\u4E00\u81F4\uFF09`,
            elementId: r.id
          });
        }
        const sync = ctx.relations.find((x) => x.id === replyTo);
        const syncKind = typeof sync?.props?.kind === "string" ? sync.props.kind : "sync";
        if (syncKind === "sync")
          paired.add(replyTo);
        if (sync && syncKind === "sync") {
          const sFrom = sync.from.split(":")[0] ?? sync.from;
          const sTo = sync.to.split(":")[0] ?? sync.to;
          const rFrom = r.from.split(":")[0] ?? r.from;
          const rTo = r.to.split(":")[0] ?? r.to;
          if (rFrom !== sTo || rTo !== sFrom) {
            out.push({
              code: "seq/reverse-return",
              severity: "error",
              message: `${r.id}\uFF1Areturn \u65B9\u5411\u5E94\u4E0E ${replyTo} \u76F8\u53CD\uFF08${sTo} \u2192 ${sFrom}\uFF09`,
              elementId: r.id
            });
          }
        }
      });
      for (const r of ctx.relations) {
        if (r.kind !== "message")
          continue;
        const k = typeof r.props?.kind === "string" ? r.props.kind : "sync";
        if (k === "sync" && !paired.has(r.id)) {
          out.push({
            code: "seq/reply-pairing",
            severity: "warning",
            message: `${r.id} \u662F\u540C\u6B65\u6D88\u606F\uFF0C\u4F46\u6CA1\u6709\u914D\u5BF9\u7684 return`,
            elementId: r.id,
            fixHint: "\u8865\u4E00\u6761 return\uFF0C\u6216\u628A props.kind \u6539\u6210 async"
          });
        }
      }
      return out;
    }
  ]
};
var STATE = {
  ref: "state@1",
  elements: ["initial", "final", "state", "choice", "composite"],
  relations: {
    transition: {
      from: ["initial", "state", "choice", "composite"],
      to: ["state", "choice", "composite", "final"]
    }
  },
  requiredProps: {},
  propEnums: {},
  rules: [
    (ctx) => {
      const out = [];
      const topInitials = ctx.elements.filter((e) => e.kind === "initial" && !e.parent);
      if (topInitials.length !== 1) {
        out.push({
          code: "state/initial-count",
          severity: "error",
          message: `\u9876\u5C42 initial \u5FC5\u987B\u6070\u597D 1 \u4E2A\uFF08\u5F53\u524D ${topInitials.length}\uFF09`,
          fixHint: "\u4FDD\u7559\u552F\u4E00\u7684\u5165\u53E3\u72B6\u6001"
        });
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const kindOf = new Map(ctx.elements.map((e) => [e.id, e.kind]));
      for (const r of ctx.relations) {
        if (r.kind !== "transition")
          continue;
        const from = r.from.split(":")[0] ?? r.from;
        if (kindOf.get(from) === "final") {
          out.push({
            code: "state/final-outgoing",
            severity: "error",
            message: `${r.id}\uFF1Afinal \u72B6\u6001\u4E0D\u80FD\u6709\u51FA\u8FB9`,
            elementId: r.id,
            fixHint: "\u5220\u9664\u8BE5\u8FC1\u79FB\uFF0C\u6216\u628A\u6E90\u72B6\u6001\u6539\u6210 state"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const initial = ctx.elements.find((e) => e.kind === "initial" && !e.parent);
      if (!initial)
        return out;
      const edges = ctx.relations.filter((r) => r.kind === "transition").map((r) => ({
        from: r.from.split(":")[0] ?? r.from,
        to: r.to.split(":")[0] ?? r.to
      }));
      const adj = /* @__PURE__ */ new Map();
      const rev = /* @__PURE__ */ new Map();
      for (const e of edges) {
        if (!adj.has(e.from))
          adj.set(e.from, []);
        adj.get(e.from).push(e.to);
        if (!rev.has(e.to))
          rev.set(e.to, []);
        rev.get(e.to).push(e.from);
      }
      const walk = (start, graph) => {
        const seen = /* @__PURE__ */ new Set([start]);
        const queue = [start];
        while (queue.length > 0) {
          const u = queue.shift();
          for (const v of graph.get(u) ?? []) {
            if (!seen.has(v)) {
              seen.add(v);
              queue.push(v);
            }
          }
        }
        return seen;
      };
      const forwards = walk(initial.id, adj);
      const finals = ctx.elements.filter((e) => e.kind === "final").map((e) => e.id);
      const backward = /* @__PURE__ */ new Set();
      for (const f of finals) {
        for (const id of walk(f, rev))
          backward.add(id);
      }
      for (const el of ctx.elements) {
        if (el.kind !== "state" && el.kind !== "choice" && el.kind !== "composite")
          continue;
        if (!forwards.has(el.id)) {
          out.push({
            code: "state/unreachable",
            severity: "warning",
            message: `${el.id} \u4ECE initial \u4E0D\u53EF\u8FBE`,
            elementId: el.id
          });
        }
        if (!backward.has(el.id)) {
          out.push({
            code: "state/no-final-path",
            severity: "warning",
            message: `${el.id} \u65E0\u6CD5\u5230\u8FBE\u4EFB\u4F55 final`,
            elementId: el.id,
            fixHint: "\u8865\u4E00\u6761\u901A\u5F80 final \u7684\u8FC1\u79FB"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const groups = /* @__PURE__ */ new Map();
      for (const r of ctx.relations) {
        if (r.kind !== "transition")
          continue;
        const trigger = String(r.props?.trigger ?? "");
        const guard = String(r.props?.guard ?? "");
        const key = `${r.from.split(":")[0] ?? r.from}|${trigger}|${guard}`;
        if (!groups.has(key))
          groups.set(key, /* @__PURE__ */ new Set());
        groups.get(key).add(r.to.split(":")[0] ?? r.to);
      }
      for (const [key, targets] of groups) {
        if (targets.size > 1) {
          out.push({
            code: "state/transition-conflict",
            severity: "error",
            message: `\u540C\u4E00 (from, trigger, guard) \u6709 ${targets.size} \u4E2A\u4E0D\u540C\u76EE\u6807\uFF1A${key}`,
            fixHint: "\u8865 guard \u533A\u5206\uFF0C\u6216\u5408\u5E76\u4E3A\u4E00\u6761\u8FC1\u79FB"
          });
        }
      }
      return out;
    },
    (ctx) => {
      const out = [];
      const children = /* @__PURE__ */ new Map();
      for (const el of ctx.elements) {
        if (!el.parent)
          continue;
        if (!children.has(el.parent))
          children.set(el.parent, []);
        children.get(el.parent).push(el.id);
      }
      const kindOf = new Map(ctx.elements.map((e) => [e.id, e.kind]));
      for (const el of ctx.elements) {
        if (el.kind !== "composite")
          continue;
        const kids = children.get(el.id) ?? [];
        if (kids.length === 0)
          continue;
        const hasInitial = kids.some((id) => kindOf.get(id) === "initial");
        if (!hasInitial) {
          out.push({
            code: "state/composite-initial",
            severity: "error",
            message: `${el.id}\uFF08composite\uFF09\u7F3A\u5C11 initial \u5B50\u72B6\u6001`,
            elementId: el.id,
            fixHint: "\u4E3A\u7EC4\u5408\u72B6\u6001\u52A0\u4E00\u4E2A initial \u5B50\u72B6\u6001"
          });
        }
      }
      return out;
    }
  ]
};
var ALL_KINDS = [
  ...new Set([
    C4_CONTAINER.elements,
    DFD.elements,
    ER.elements,
    FLOWCHART.elements,
    C4_CONTEXT.elements,
    DEPLOYMENT.elements,
    C4_COMPONENT.elements,
    GRAPH.elements,
    SEQUENCE.elements,
    STATE.elements
  ].flat())
].sort();
var ALL_REL_KINDS = [
  .../* @__PURE__ */ new Set([
    ...Object.keys(C4_CONTAINER.relations),
    ...Object.keys(DFD.relations),
    ...Object.keys(ER.relations),
    ...Object.keys(FLOWCHART.relations),
    ...Object.keys(C4_CONTEXT.relations),
    ...Object.keys(DEPLOYMENT.relations),
    ...Object.keys(C4_COMPONENT.relations),
    ...Object.keys(GRAPH.relations),
    ...Object.keys(SEQUENCE.relations),
    ...Object.keys(STATE.relations)
  ])
].sort();
var MIXED = {
  ref: "mixed@1",
  elements: ALL_KINDS,
  relations: Object.fromEntries(
    ALL_REL_KINDS.map((kind) => [kind, { from: ALL_KINDS, to: ALL_KINDS }])
  ),
  requiredProps: {
    container: ["tech"],
    datastore: ["tech", "storage_kind"],
    "data-store": [],
    queue: ["tech"]
  },
  propEnums: {
    datastore: { storage_kind: ["rdbms", "kv", "object", "search", "file"] }
  }
};
var REGISTRY = {
  [C4_CONTAINER.ref]: C4_CONTAINER,
  [DFD.ref]: DFD,
  [ER.ref]: ER,
  [FLOWCHART.ref]: FLOWCHART,
  [C4_CONTEXT.ref]: C4_CONTEXT,
  [DEPLOYMENT.ref]: DEPLOYMENT,
  [C4_COMPONENT.ref]: C4_COMPONENT,
  [GRAPH.ref]: GRAPH,
  [SEQUENCE.ref]: SEQUENCE,
  [STATE.ref]: STATE,
  [MIXED.ref]: MIXED
};
function getProfile(ref) {
  return REGISTRY[ref];
}

// packages/validate/src/index.ts
var cachedValidator = null;
function getValidator() {
  if (cachedValidator)
    return cachedValidator;
  const ajv = new import__.default({ allErrors: true, strict: false });
  (0, import_ajv_formats.default)(ajv);
  const schemaPath = join2(findRepoRoot(), "schema", "kernel.schema.json");
  const schema2 = JSON.parse(readTextFile(schemaPath));
  cachedValidator = ajv.compile(schema2);
  return cachedValidator;
}
function idAtPath(doc, instancePath) {
  const segs = instancePath.split("/").filter(Boolean);
  if (segs.length < 2)
    return void 0;
  const [coll, indexStr] = segs;
  const index = Number(indexStr);
  if (!Number.isInteger(index))
    return void 0;
  const lists = {
    elements: doc.elements,
    relations: doc.relations,
    frames: doc.frames,
    views: doc.views,
    annotations: doc.annotations,
    constraints: doc.constraints
  };
  const list = lists[coll ?? ""];
  const item = list?.[index];
  return typeof item?.id === "string" ? item.id : void 0;
}
function hintFor(err) {
  switch (err.keyword) {
    case "required":
      return `\u8865\u4E0A\u5FC5\u586B\u5B57\u6BB5 ${String(err.params?.missingProperty ?? "")}`;
    case "additionalProperties":
      return `\u5220\u9664\u672A\u77E5\u5B57\u6BB5 "${String(err.params?.additionalProperty ?? "")}"\uFF0C\u81EA\u5B9A\u4E49\u5B57\u6BB5\u8BF7\u7528 x- \u524D\u7F00`;
    case "enum":
      return `\u53D6\u503C\u5FC5\u987B\u662F\uFF1A${String((err.params?.allowedValues ?? []).join(" | "))}`;
    case "pattern":
      return "\u68C0\u67E5 ID / \u7248\u672C\u53F7\u683C\u5F0F\uFF08\u89C1 schema/README.md\uFF09";
    case "const":
      return `\u5B57\u6BB5\u503C\u5FC5\u987B\u4E3A ${String(err.params?.allowedValue ?? "")}`;
    case "type":
      return `\u7C7B\u578B\u5E94\u4E3A ${String(err.params?.type ?? "")}`;
    default:
      return "\u6309 schema/kernel.schema.json \u4FEE\u6B63";
  }
}
function validateL1(doc, file) {
  const validate = getValidator();
  if (validate(doc))
    return [];
  return (validate.errors ?? []).map((err) => ({
    code: `schema/${String(err.keyword)}`,
    level: "L1",
    severity: "error",
    message: `${err.instancePath || "/"} ${err.message ?? ""}`.trim(),
    elementId: idAtPath(doc, err.instancePath ?? ""),
    path: file,
    fixHint: hintFor(err)
  }));
}
var baseEndpoint = (ref) => ref.split(":")[0] ?? ref;
function validateL2(doc, file) {
  const findings = [];
  const elements = doc.elements ?? [];
  const relations = doc.relations ?? [];
  const frames = doc.frames ?? [];
  const views = doc.views ?? [];
  const annotations = doc.annotations ?? [];
  const constraints = doc.constraints ?? [];
  const seen = /* @__PURE__ */ new Map();
  const collections = [
    ["elements", elements],
    ["relations", relations],
    ["frames", frames],
    ["views", views],
    ["annotations", annotations],
    ["constraints", constraints]
  ];
  for (const [name, list] of collections) {
    for (const item of list) {
      const id = item.id;
      if (!id)
        continue;
      const prev = seen.get(id);
      if (prev) {
        findings.push({
          code: "kernel/duplicate-id",
          level: "L2",
          severity: "error",
          message: `id "${id}" \u91CD\u590D\uFF08\u9996\u6B21\u51FA\u73B0\u5728 ${prev}\uFF09`,
          elementId: id,
          path: file,
          fixHint: "ID \u5168\u5C40\u552F\u4E00\u4E14\u6C38\u4E0D\u590D\u7528"
        });
      } else {
        seen.set(id, name);
      }
    }
  }
  const elIds = new Set(elements.map((e) => e.id));
  const relIds = new Set(relations.map((r) => r.id));
  const frameIds = new Set(frames.map((f) => f.id));
  const viewIds = new Set(views.map((v) => v.id));
  for (const rel of relations) {
    for (const [side, ref] of [
      ["from", rel.from],
      ["to", rel.to]
    ]) {
      const id = baseEndpoint(String(ref ?? ""));
      if (!elIds.has(id)) {
        findings.push({
          code: "kernel/dangling-ref",
          level: "L2",
          severity: "error",
          message: `${rel.id}.${side} \u6307\u5411\u4E0D\u5B58\u5728\u7684\u5143\u7D20 "${id}"`,
          elementId: rel.id,
          path: file,
          fixHint: "\u6539\u4E3A\u5DF2\u5B58\u5728\u7684 e.* id\uFF0C\u6216\u8865\u4E0A\u8BE5\u5143\u7D20\u5B9A\u4E49"
        });
      }
    }
  }
  const weakStatuses = /* @__PURE__ */ new Set(["planned", "not_connected"]);
  const elImplStatus = new Map(elements.map((e) => [e.id, e.impl_status ?? "implemented"]));
  for (const rel of relations) {
    if (rel.impl_status !== "implemented")
      continue;
    for (const [side, ref] of [
      ["from", rel.from],
      ["to", rel.to]
    ]) {
      const id = baseEndpoint(String(ref ?? ""));
      const status = elImplStatus.get(id) ?? "implemented";
      if (weakStatuses.has(status)) {
        findings.push({
          code: "impl-status/incoming",
          level: "L2",
          severity: "warning",
          message: `${rel.id} \u58F0\u660E implemented\uFF0C\u4F46 ${side} \u7AEF ${id} \u4E3A ${status}`,
          elementId: rel.id,
          path: file,
          fixHint: "\u628A\u5173\u7CFB\u6539\u4E3A planned/partial\uFF0C\u6216\u66F4\u65B0\u8BE5\u5143\u7D20\u7684 impl_status"
        });
      }
    }
  }
  for (const frame of frames) {
    for (const m of frame.members ?? []) {
      if (!elIds.has(m)) {
        findings.push({
          code: "kernel/dangling-ref",
          level: "L2",
          severity: "error",
          message: `${frame.id}.members \u542B\u4E0D\u5B58\u5728\u7684\u5143\u7D20 "${m}"`,
          elementId: frame.id,
          path: file,
          fixHint: "\u5220\u9664\u8BE5\u6210\u5458\u6216\u8865\u5143\u7D20\u5B9A\u4E49"
        });
      }
    }
  }
  const targetSets = {
    element: elIds,
    relation: relIds,
    frame: frameIds,
    view: viewIds
  };
  for (const ann of annotations) {
    const target = ann.target;
    if (!target)
      continue;
    if (target.kind === "region") {
      if (!viewIds.has(target.view)) {
        findings.push({
          code: "kernel/dangling-ref",
          level: "L2",
          severity: "error",
          message: `${ann.id}.target.view \u6307\u5411\u4E0D\u5B58\u5728\u7684\u89C6\u56FE "${target.view}"`,
          elementId: ann.id,
          path: file,
          fixHint: "\u6539\u4E3A\u5DF2\u5B58\u5728\u7684 v.* \u89C6\u56FE id"
        });
      }
      continue;
    }
    if (target.kind === "document")
      continue;
    const set2 = targetSets[target.kind];
    if (set2 && !set2.has(target.id)) {
      findings.push({
        code: "kernel/dangling-ref",
        level: "L2",
        severity: "error",
        message: `${ann.id}.target \u6307\u5411\u4E0D\u5B58\u5728\u7684 ${target.kind} "${target.id}"`,
        elementId: ann.id,
        path: file,
        fixHint: "\u4FEE\u6B63 target.id \u6216\u5220\u9664\u8BE5\u6279\u6CE8"
      });
    }
  }
  const parentOf = /* @__PURE__ */ new Map();
  for (const el of elements) {
    if (!el.parent)
      continue;
    if (!elIds.has(el.parent)) {
      findings.push({
        code: "kernel/dangling-ref",
        level: "L2",
        severity: "error",
        message: `${el.id}.parent \u6307\u5411\u4E0D\u5B58\u5728\u7684\u5143\u7D20 "${el.parent}"`,
        elementId: el.id,
        path: file,
        fixHint: "\u8865\u4E0A\u7236\u5143\u7D20\uFF0C\u6216\u5220\u9664 parent"
      });
    } else {
      parentOf.set(el.id, el.parent);
    }
  }
  for (const el of elements) {
    const chain = /* @__PURE__ */ new Set([el.id]);
    let cur = parentOf.get(el.id);
    while (cur) {
      if (chain.has(cur)) {
        findings.push({
          code: "kernel/parent-cycle",
          level: "L2",
          severity: "error",
          message: `${el.id} \u7684 parent \u94FE\u5B58\u5728\u73AF`,
          elementId: el.id,
          path: file,
          fixHint: "\u6253\u65AD parent \u73AF"
        });
        break;
      }
      chain.add(cur);
      cur = parentOf.get(cur);
    }
  }
  const selectorChecks = [
    ["elements", elIds],
    ["relations", relIds],
    ["frames", frameIds]
  ];
  for (const view of views) {
    for (const block of ["include", "exclude"]) {
      const sel = view[block];
      if (!sel)
        continue;
      for (const [field, set2] of selectorChecks) {
        for (const token of sel[field] ?? []) {
          if (token.includes("*") || token.startsWith("tag:"))
            continue;
          if (!set2.has(token)) {
            findings.push({
              code: "kernel/dangling-ref",
              level: "L2",
              severity: "error",
              message: `${view.id}.${block}.${field} \u542B\u4E0D\u5B58\u5728\u7684 id "${token}"`,
              elementId: view.id,
              path: file,
              fixHint: "\u4FEE\u6B63\u9009\u62E9\u5668\u6216\u4F7F\u7528\u901A\u914D\uFF08\u5982 e.*\uFF09"
            });
          }
        }
      }
    }
  }
  const linkGroups = [];
  if (doc.links)
    linkGroups.push({ owner: "document", links: doc.links });
  for (const el of elements) {
    if (el.links)
      linkGroups.push({ owner: el.id, links: el.links });
  }
  for (const group of linkGroups) {
    for (const link of group.links) {
      const adrOk = /^\d{4}$/.test(link.ref) || /(^|\/)\d{4}-[^/]*\.md$/.test(link.ref);
      if (link.kind === "adr" && !adrOk) {
        findings.push({
          code: "link/adr-format",
          level: "L2",
          severity: "error",
          message: `${group.owner} \u7684 adr link "${link.ref}" \u5FC5\u987B\u662F 4 \u4F4D\u7F16\u53F7`,
          elementId: group.owner === "document" ? void 0 : group.owner,
          path: file,
          fixHint: "\u7528 0001 \u8FD9\u6837\u7684 4 \u4F4D\u7F16\u53F7\uFF0C\u6216 adr/0001-xxx.md \u8DEF\u5F84\u5F15\u7528 ADR"
        });
      }
      if (link.kind === "url" && !/^https?:\/\//.test(link.ref)) {
        findings.push({
          code: "link/url-format",
          level: "L2",
          severity: "error",
          message: `${group.owner} \u7684 url link "${link.ref}" \u5FC5\u987B\u4EE5 http(s):// \u5F00\u5934`,
          elementId: group.owner === "document" ? void 0 : group.owner,
          path: file
        });
      }
    }
  }
  return findings;
}
function validateL3(doc, file) {
  const profile = getProfile(doc.profile);
  if (!profile) {
    return [
      {
        code: "profile/unknown",
        level: "L3",
        severity: "error",
        message: `\u672A\u6CE8\u518C\u7684\u5256\u9762 "${doc.profile}"`,
        path: file,
        fixHint: "\u4F7F\u7528\u5DF2\u6CE8\u518C\u5256\u9762\uFF0C\u6216\u5728 packages/profile \u4E2D\u767B\u8BB0\u65B0\u5256\u9762"
      }
    ];
  }
  const findings = [];
  const elements = doc.elements ?? [];
  const relations = doc.relations ?? [];
  const byId = new Map(elements.map((e) => [e.id, e]));
  for (const el of elements) {
    if (!profile.elements.includes(el.kind)) {
      findings.push({
        code: "profile/vocabulary",
        level: "L3",
        severity: "error",
        message: `${el.id} \u7684 kind "${el.kind}" \u4E0D\u5728 ${profile.ref} \u8BCD\u8868\u4E2D`,
        elementId: el.id,
        path: file,
        fixHint: `\u53EF\u7528 kind\uFF1A${profile.elements.join(" | ")}`
      });
      continue;
    }
    for (const prop of profile.requiredProps[el.kind] ?? []) {
      const value = el[prop] ?? (el.props ? el.props[prop] : void 0);
      if (value === void 0 || value === null || value === "") {
        findings.push({
          code: "profile/required-prop",
          level: "L3",
          severity: "error",
          message: `${el.id}\uFF08${el.kind}\uFF09\u7F3A\u5C11\u5FC5\u586B\u5C5E\u6027 "${prop}"`,
          elementId: el.id,
          path: file,
          fixHint: `\u5728\u5143\u7D20\u4E0A\u8865 ${prop}: <\u503C>`
        });
      }
    }
    for (const [prop, allowed] of Object.entries(profile.propEnums[el.kind] ?? {})) {
      const value = el[prop] ?? el.props?.[prop];
      if (value !== void 0 && !allowed.includes(String(value))) {
        findings.push({
          code: "profile/prop-enum",
          level: "L3",
          severity: "error",
          message: `${el.id}.${prop} = "${String(value)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`,
          elementId: el.id,
          path: file,
          fixHint: `\u5141\u8BB8\u503C\uFF1A${allowed.join(" | ")}`
        });
      }
    }
  }
  for (const rel of relations) {
    const rule = profile.relations[rel.kind];
    if (!rule) {
      findings.push({
        code: "profile/vocabulary",
        level: "L3",
        severity: "error",
        message: `${rel.id} \u7684\u5173\u7CFB\u7C7B\u578B "${rel.kind}" \u4E0D\u5728 ${profile.ref} \u8BCD\u8868\u4E2D`,
        elementId: rel.id,
        path: file,
        fixHint: `\u53EF\u7528\u5173\u7CFB\uFF1A${Object.keys(profile.relations).join(" | ")}`
      });
      continue;
    }
    const fromEl = byId.get(baseEndpoint(rel.from));
    const toEl = byId.get(baseEndpoint(rel.to));
    if (fromEl && !rule.from.includes(fromEl.kind)) {
      findings.push({
        code: "profile/relation-matrix",
        level: "L3",
        severity: "error",
        message: `${rel.id}\uFF1A${rel.kind} \u7684\u6E90\u4E0D\u80FD\u662F ${fromEl.kind}`,
        elementId: rel.id,
        path: file,
        fixHint: `\u6E90\u5141\u8BB8\uFF1A${rule.from.join(" | ")}`
      });
    }
    if (toEl && !rule.to.includes(toEl.kind)) {
      findings.push({
        code: "profile/relation-matrix",
        level: "L3",
        severity: "error",
        message: `${rel.id}\uFF1A${rel.kind} \u7684\u76EE\u6807\u4E0D\u80FD\u662F ${toEl.kind}\uFF08${toEl.id}\uFF09`,
        elementId: rel.id,
        path: file,
        fixHint: `\u76EE\u6807\u5141\u8BB8\uFF1A${rule.to.join(" | ")}`
      });
    }
  }
  const hasStoreIo = Boolean(profile.relations["reads"] || profile.relations["writes"]);
  if (hasStoreIo) {
    for (const rel of relations) {
      const fromEl = byId.get(baseEndpoint(rel.from));
      const toEl = byId.get(baseEndpoint(rel.to));
      if (fromEl && toEl && fromEl.kind === "datastore" && toEl.kind === "datastore") {
        findings.push({
          code: "rule/no-direct-relation",
          level: "L3",
          severity: "error",
          message: `${rel.id}\uFF1Adatastore \u4E4B\u95F4\u4E0D\u5F97\u76F4\u8FDE\uFF08${fromEl.id} \u2192 ${toEl.id}\uFF09`,
          elementId: rel.id,
          path: file,
          fixHint: "\u6539\u4E3A\u7ECF\u7531 container \u4E2D\u8F6C"
        });
      }
    }
    for (const el of elements) {
      if (el.kind !== "datastore")
        continue;
      const hit = relations.some(
        (r) => baseEndpoint(r.from) === el.id || baseEndpoint(r.to) === el.id
      );
      if (!hit) {
        findings.push({
          code: "rule/store-unreachable",
          level: "L3",
          severity: "warning",
          message: `${el.id} \u662F datastore\uFF0C\u4F46\u6CA1\u6709\u4EFB\u4F55 reads/writes \u547D\u4E2D`,
          elementId: el.id,
          path: file,
          fixHint: "\u8865\u4E00\u6761 reads/writes\uFF0C\u6216\u5220\u9664\u8BE5\u5B58\u50A8"
        });
      }
    }
  }
  for (const rule of profile.rules ?? []) {
    for (const r of rule({ doc, elements, relations })) {
      findings.push({
        code: r.code,
        level: "L3",
        severity: r.severity,
        message: r.message,
        elementId: r.elementId,
        path: file,
        fixHint: r.fixHint
      });
    }
  }
  return findings;
}
function checkDocument(doc, file) {
  const findings = [
    ...validateL1(doc, file),
    ...validateL2(doc, file),
    ...validateL3(doc, file)
  ];
  return sortFindings(findings);
}

// packages/patch/src/parse.ts
var finding = (code, message, fixHint) => ({ code, level: "L4", severity: "error", message, fixHint });
var STATUS_PATH = /^\/annotations\/([^/]+)\/status$/;
var REMOVE_PATH = /^\/annotations\/([^/]+)$/;
var ELEMENT_PATH = /^\/elements\/([^/]+)$/;
var RELATION_PATH = /^\/relations\/([^/]+)$/;
function classifyOps(ops) {
  const adds = [];
  const statuses = [];
  const removes = [];
  const edits = [];
  const elementAdds = [];
  const elementRemoves = [];
  const relationAdds = [];
  const relationRemoves = [];
  const unknown = [];
  for (const op of ops ?? []) {
    if (op.op === "add" && op.path === "/annotations/-") {
      adds.push(op);
      continue;
    }
    if (op.op === "add" && op.path === "/elements/-") {
      elementAdds.push(op);
      continue;
    }
    if (op.op === "add" && op.path === "/relations/-") {
      relationAdds.push(op);
      continue;
    }
    const em = ELEMENT_PATH.exec(op.path ?? "");
    if (op.op === "remove" && em) {
      elementRemoves.push(em[1]);
      continue;
    }
    const rm2 = RELATION_PATH.exec(op.path ?? "");
    if (op.op === "remove" && rm2) {
      relationRemoves.push(rm2[1]);
      continue;
    }
    const m = STATUS_PATH.exec(op.path ?? "");
    if (op.op === "replace" && m) {
      statuses.push({ id: m[1], status: String(op.value) });
      continue;
    }
    const rm = REMOVE_PATH.exec(op.path ?? "");
    if (op.op === "remove" && rm) {
      removes.push(rm[1]);
      continue;
    }
    if (op.op === "replace" && rm) {
      edits.push({ id: rm[1], value: op.value ?? {} });
      continue;
    }
    unknown.push(op);
  }
  return { adds, statuses, removes, edits, elementAdds, elementRemoves, relationAdds, relationRemoves, unknown };
}
function parsePatch(text, file = "patch.json") {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { findings: [finding("patch/json", `\u8865\u4E01\u4E0D\u662F\u5408\u6CD5 JSON: ${e.message}`)] };
  }
  const p = data;
  const findings = [];
  if (typeof p.doc !== "string")
    findings.push(finding("patch/schema", "\u7F3A\u5C11 doc"));
  if (typeof p.base_rev !== "number")
    findings.push(finding("patch/schema", "\u7F3A\u5C11 base_rev"));
  if (typeof p.intent !== "string")
    findings.push(finding("patch/schema", "\u7F3A\u5C11 intent"));
  if (!Array.isArray(p.ops))
    findings.push(finding("patch/schema", "\u7F3A\u5C11 ops \u6570\u7EC4"));
  if (findings.length > 0)
    return { findings };
  return { patch: p, findings: [] };
}

// packages/patch/src/gate.ts
function parseActor(raw) {
  if (raw.startsWith("human:"))
    return { kind: "human", id: raw };
  if (raw.startsWith("ai:"))
    return { kind: "ai", id: raw };
  return null;
}
var ULID_ID = /^a\.[0-9A-HJKMNP-TV-Z]{12,26}$/;
var ANNOTATION_TYPES = ["risk", "question", "decision", "todo", "defect", "smell"];
var SEVERITIES = ["blocker", "high", "medium", "low"];
var STATUSES = ["open", "ack", "resolved", "wontfix", "superseded"];
var DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
var TRANSITIONS = {
  open: ["ack", "resolved", "wontfix"],
  ack: ["resolved", "wontfix", "open"],
  resolved: ["open"],
  wontfix: ["open"],
  superseded: []
};
function targetExists(doc, kind, id) {
  const sets = {
    element: new Set((doc.elements ?? []).map((e) => e.id)),
    relation: new Set((doc.relations ?? []).map((r) => r.id)),
    frame: new Set((doc.frames ?? []).map((f) => f.id)),
    view: new Set((doc.views ?? []).map((v) => v.id))
  };
  return Boolean(sets[kind]?.has(id));
}
var IMPL_STATUSES = ["implemented", "partial", "planned", "not_connected", "unknown"];
var EVIDENCE_KINDS = ["doc", "code"];
var EVIDENCE_LINES = /^[0-9]+(-[0-9]+)?$/;
function validateTypedObjectFields(kind, value) {
  const out = [];
  const raw = value ?? {};
  if (raw.impl_status !== void 0 && !IMPL_STATUSES.includes(String(raw.impl_status))) {
    out.push(
      finding(
        "gate/impl-status",
        `impl_status "${String(raw.impl_status)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`,
        IMPL_STATUSES.join(" | ")
      )
    );
  }
  if (raw.evidence !== void 0) {
    const evidence = raw.evidence;
    if (!Array.isArray(evidence)) {
      out.push(
        finding(
          "gate/evidence",
          "evidence \u5FC5\u987B\u662F\u6570\u7EC4",
          "evidence: [{ kind: doc|code, path, lines? }]"
        )
      );
    } else {
      for (let i = 0; i < evidence.length; i++) {
        const item = evidence[i] ?? {};
        const kindValue = item.kind;
        const pathValue = item.path;
        const hasKind = typeof kindValue === "string" && EVIDENCE_KINDS.includes(kindValue);
        const hasPath = typeof pathValue === "string" && pathValue.length > 0;
        if (!hasKind || !hasPath) {
          const miss = !hasKind && hasPath ? "kind\uFF08doc|code\uFF09" : !hasPath && hasKind ? "path" : "kind \u4E0E path";
          out.push(
            finding(
              "gate/evidence",
              `evidence[${i}] \u7F3A\u5C11\u6216\u975E\u6CD5 ${miss}`,
              "\u6BCF\u9879\u5FC5\u987B\u5305\u542B kind\uFF08doc|code\uFF09\u4E0E path\uFF08\u4ED3\u5E93\u76F8\u5BF9 POSIX \u8DEF\u5F84\uFF09"
            )
          );
          continue;
        }
        if (item.lines !== void 0 && !(typeof item.lines === "string" && EVIDENCE_LINES.test(item.lines))) {
          out.push(
            finding(
              "gate/evidence-lines",
              `evidence[${i}].lines \u5FC5\u987B\u662F "12" \u6216 "12-34"\uFF0C\u5B9E\u9645 ${JSON.stringify(item.lines)}`,
              "lines \u5F62\u5982 12 \u6216 12-34"
            )
          );
        }
      }
    }
  }
  if (kind !== "relation" && raw.segment !== void 0) {
    out.push(
      finding(
        "gate/segment-kind",
        `segment \u53EA\u80FD\u7528\u4E8E relation \u5BF9\u8C61\uFF0C\u5B9E\u9645 kind=${kind}`,
        "\u5220\u9664 segment\uFF0C\u6216\u628A\u5BF9\u8C61\u6539\u4E3A relation"
      )
    );
  }
  return out;
}
function gatePatch(doc, patch, options) {
  const out = [];
  const actor = options.actor;
  if (patch.doc !== doc.id) {
    out.push(finding("gate/target", `\u8865\u4E01\u76EE\u6807 ${patch.doc} \u4E0E\u6587\u6863 id ${doc.id} \u4E0D\u4E00\u81F4`));
  }
  const rev = doc.meta?.rev ?? 0;
  if (patch.base_rev !== rev) {
    out.push(
      finding(
        "gate/stale",
        `\u8865\u4E01\u57FA\u4E8E rev ${patch.base_rev}\uFF0C\u6587\u6863\u5DF2\u662F rev ${rev}`,
        "\u8BA9 Agent \u91CD\u65B0\u5BFC\u51FA\u8865\u4E01\uFF08\u57FA\u4E8E\u6700\u65B0 rev\uFF09"
      )
    );
  }
  if (!patch.intent || !patch.intent.trim()) {
    out.push(finding("gate/intent", "\u8865\u4E01\u7F3A\u5C11 intent\uFF08\u65E0\u6CD5\u5BA1\u8BA1\uFF09"));
  }
  if (!Array.isArray(patch.ops) || patch.ops.length === 0) {
    out.push(finding("gate/empty", "\u8865\u4E01\u6CA1\u6709\u4EFB\u4F55\u64CD\u4F5C"));
  }
  const existingIds = new Set((doc.annotations ?? []).map((a) => a.id));
  const seenIds = /* @__PURE__ */ new Set();
  for (const op of patch.ops ?? []) {
    if (op.op !== "add" || op.path !== "/annotations/-") {
      const rm = REMOVE_PATH.exec(op.path ?? "");
      if (op.op === "remove" && rm) {
        const id2 = rm[1];
        if (actor.kind === "ai") {
          out.push(finding("gate/remove-actor", "AI \u4E0D\u5F97\u5220\u9664\u6279\u6CE8\uFF08\u5220\u9664\u662F\u4EBA\u7C7B\u6743\u9650\uFF09"));
        }
        if (!existingIds.has(id2)) {
          out.push(finding("gate/target", `\u6279\u6CE8 ${id2} \u4E0D\u5B58\u5728`));
        }
        continue;
      }
      if (op.op === "replace" && rm) {
        const id2 = rm[1];
        const v2 = op.value ?? {};
        if (actor.kind === "ai") {
          out.push(finding("gate/edit-actor", "AI \u4E0D\u5F97\u7F16\u8F91\u6279\u6CE8\u5185\u5BB9\uFF08\u7F16\u8F91\u662F\u4EBA\u7C7B\u6743\u9650\uFF09"));
        }
        const ann = (doc.annotations ?? []).find((a) => a.id === id2);
        if (!ann) {
          out.push(finding("gate/target", `\u6279\u6CE8 ${id2} \u4E0D\u5B58\u5728`));
          continue;
        }
        if (JSON.stringify(v2.target ?? {}) !== JSON.stringify(ann.target)) {
          out.push(finding("gate/edit-target", "\u7F16\u8F91\u4E0D\u5F97\u6539\u53D8\u6279\u6CE8\u6307\u5411\u7684 target"));
        }
        if (String(v2.author ?? "") !== ann.author) {
          out.push(finding("gate/edit-author", "\u7F16\u8F91\u4E0D\u5F97\u6539 author"));
        }
        if (String(v2.created ?? "") !== ann.created) {
          out.push(finding("gate/edit-created", "\u7F16\u8F91\u4E0D\u5F97\u6539 created"));
        }
        if (String(v2.status ?? "") !== ann.status) {
          out.push(finding("gate/edit-status", "\u6574\u5757\u7F16\u8F91\u4E0D\u5F97\u6539 status\uFF1B\u72B6\u6001\u6D41\u8F6C\u8BF7\u7528 replace .../status"));
        }
        if (!v2.title || String(v2.title).trim().length === 0) {
          out.push(finding("gate/title", "\u6279\u6CE8 title \u4E0D\u80FD\u4E3A\u7A7A"));
        }
        if (!ANNOTATION_TYPES.includes(String(v2.type))) {
          out.push(finding("gate/type", `\u6279\u6CE8 type "${String(v2.type)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, ANNOTATION_TYPES.join(" | ")));
        }
        if (!SEVERITIES.includes(String(v2.severity))) {
          out.push(finding("gate/severity", `\u6279\u6CE8 severity "${String(v2.severity)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, SEVERITIES.join(" | ")));
        }
        continue;
      }
      const m = STATUS_PATH.exec(op.path ?? "");
      if (op.op === "replace" && m) {
        const id2 = m[1];
        const nextStatus = String(op.value);
        if (actor.kind === "ai") {
          out.push(
            finding(
              "gate/status-actor",
              "AI \u4E0D\u5F97\u53D8\u66F4\u6279\u6CE8\u72B6\u6001\uFF08open/ack/resolved \u662F\u4EBA\u7C7B\u5224\u65AD\uFF09",
              "AI \u53EF\u4EE5\u65B0\u589E\u6279\u6CE8\u8868\u8FBE\u610F\u89C1\uFF0C\u72B6\u6001\u6D41\u8F6C\u7531\u4EBA\u505A"
            )
          );
        }
        const ann = (doc.annotations ?? []).find((a) => a.id === id2);
        if (!ann) {
          out.push(finding("gate/target", `\u6279\u6CE8 ${id2} \u4E0D\u5B58\u5728`));
          continue;
        }
        if (!STATUSES.includes(nextStatus)) {
          out.push(finding("gate/status", `status "${nextStatus}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, STATUSES.join(" | ")));
          continue;
        }
        const allowed = TRANSITIONS[ann.status] ?? [];
        if (!allowed.includes(nextStatus)) {
          out.push(
            finding(
              "gate/transition",
              `\u4E0D\u5141\u8BB8\u7684\u72B6\u6001\u6D41\u8F6C ${ann.status} \u2192 ${nextStatus}`,
              `\u5141\u8BB8\uFF1A${allowed.join(" | ") || "\u65E0\uFF08\u7EC8\u6001\uFF09"}`
            )
          );
        }
        continue;
      }
      const em = ELEMENT_PATH.exec(op.path ?? "");
      if (op.op === "remove" && em) {
        const elId = em[1];
        if (!(doc.elements ?? []).some((e) => e.id === elId)) {
          out.push(finding("gate/element-exists", `\u5143\u7D20 ${elId} \u4E0D\u5B58\u5728`));
        }
        continue;
      }
      if (op.op === "add" && op.path === "/elements/-") {
        const ev = op.value ?? {};
        const elId = String(ev.id ?? "");
        if (!elId)
          out.push(finding("gate/element-id", "\u5143\u7D20 id \u5FC5\u586B"));
        else if ((doc.elements ?? []).some((e) => e.id === elId))
          out.push(finding("gate/element-exists", `\u5143\u7D20 ${elId} \u5DF2\u5B58\u5728`));
        if (!ev.name)
          out.push(finding("gate/element-name", "\u5143\u7D20 name \u5FC5\u586B"));
        const sub = validateTypedObjectFields("element", ev);
        out.push(...sub);
        continue;
      }
      const rm3 = RELATION_PATH.exec(op.path ?? "");
      if (op.op === "remove" && rm3) {
        const relId = rm3[1];
        if (!(doc.relations ?? []).some((r) => r.id === relId)) {
          out.push(finding("gate/relation-exists", `\u5173\u7CFB ${relId} \u4E0D\u5B58\u5728`));
        }
        continue;
      }
      if (op.op === "add" && op.path === "/relations/-") {
        const rv = op.value ?? {};
        const ends = [["from", String(rv.from ?? "")], ["to", String(rv.to ?? "")]];
        for (const [label, eid] of ends) {
          if (!(doc.elements ?? []).some((e) => e.id === eid)) {
            out.push(finding("gate/relation-endpoints", `\u5173\u7CFB ${label} "${eid}" \u4E0D\u5B58\u5728`));
          }
        }
        out.push(...validateTypedObjectFields("relation", rv));
        continue;
      }
      out.push(
        finding(
          "gate/op",
          `\u4E0D\u5141\u8BB8\u7684\u64CD\u4F5C ${op.op} ${op.path}`,
          "v0 \u95E8\u7981\u653E\u884C annotations + elements/relations \u589E\u5220\uFF1B\u6539\u8BED\u4E49\u5FC5\u987B\u8D70\u4EBA\u5DE5\u8BC4\u5BA1"
        )
      );
      continue;
    }
    const v = op.value ?? {};
    const id = String(v.id ?? "");
    if (!ULID_ID.test(id)) {
      out.push(finding("gate/annotation-id", `\u6279\u6CE8 id "${id}" \u4E0D\u5408\u6CD5\uFF08\u9700 a. + 12\u201326 \u4F4D Crockford Base32\uFF09`, `\u5143\u7D20 ${id}`));
    }
    if (existingIds.has(id) || seenIds.has(id)) {
      out.push(finding("gate/duplicate-id", `\u6279\u6CE8 id "${id}" \u91CD\u590D`));
    }
    seenIds.add(id);
    const valueAuthor = String(v.author ?? "");
    if (actor.kind === "ai") {
      if (valueAuthor.startsWith("human:")) {
        out.push(finding("gate/impersonation", `AI \u8865\u4E01\u4E0D\u5F97\u4EE5 "${valueAuthor}" \u8EAB\u4EFD\u521B\u5EFA\u6279\u6CE8`, "author \u5FC5\u987B\u4E3A ai:<agent-name>"));
      } else if (!valueAuthor.startsWith("ai:")) {
        out.push(finding("gate/author", `AI \u8865\u4E01\u7684 author \u5FC5\u987B\u662F ai:*\uFF0C\u5B9E\u9645\u4E3A "${valueAuthor}"`));
      }
      if (v.ai_hint) {
        out.push(
          finding(
            "gate/ai-hint",
            "AI \u4E0D\u5F97\u5199\u5165 ai_hint\uFF08\u8BE5\u5B57\u6BB5\u662F\u4EBA\u7ED9 AI \u7684\u6307\u4EE4\uFF09",
            "\u628A\u7ED3\u8BBA\u5199\u8FDB body\uFF1Bai_hint \u53EA\u80FD\u7531\u4EBA\u586B\u5199"
          )
        );
      }
    } else {
      if (valueAuthor.startsWith("ai:")) {
        out.push(finding("gate/impersonation", `\u4EBA\u7C7B\u8865\u4E01\u4E0D\u5F97\u4EE5 "${valueAuthor}" \u8EAB\u4EFD\u521B\u5EFA\u6279\u6CE8`));
      }
      const authorId = valueAuthor.startsWith("human:") ? valueAuthor : `human:${valueAuthor}`;
      if (actor.id !== authorId) {
        out.push(
          finding("gate/actor", `\u8865\u4E01\u4EE5 "${valueAuthor}" \u7F72\u540D\uFF0C\u4F46\u64CD\u4F5C\u8005\u662F ${actor.id}`, "author \u5FC5\u987B\u4E0E --actor \u4E00\u81F4")
        );
      }
    }
    if (!v.title || String(v.title).trim().length === 0) {
      out.push(finding("gate/title", "\u6279\u6CE8 title \u4E0D\u80FD\u4E3A\u7A7A"));
    }
    if (!ANNOTATION_TYPES.includes(String(v.type))) {
      out.push(finding("gate/type", `\u6279\u6CE8 type "${String(v.type)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, ANNOTATION_TYPES.join(" | ")));
    }
    if (!SEVERITIES.includes(String(v.severity))) {
      out.push(finding("gate/severity", `\u6279\u6CE8 severity "${String(v.severity)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, SEVERITIES.join(" | ")));
    }
    if (!STATUSES.includes(String(v.status))) {
      out.push(finding("gate/status", `\u6279\u6CE8 status "${String(v.status)}" \u4E0D\u5728\u5141\u8BB8\u503C\u5185`, STATUSES.join(" | ")));
    }
    if (!DATE_TIME.test(String(v.created ?? ""))) {
      out.push(finding("gate/created", `created \u5FC5\u987B\u662F\u5E26\u65F6\u533A\u7684 date-time\uFF0C\u5B9E\u9645 "${String(v.created)}"`));
    }
    const target = v.target ?? {};
    if (target.kind === "region") {
      if (!target.view || !targetExists(doc, "view", target.view)) {
        out.push(finding("gate/target", `region \u6279\u6CE8\u6307\u5411\u4E0D\u5B58\u5728\u7684\u89C6\u56FE "${String(target.view)}"`));
      }
    } else if (target.kind === "document") {
    } else if (!target.kind || !target.id || !targetExists(doc, target.kind, target.id) && !(target.kind === "element" && (patch.ops ?? []).some(
      (o) => o.op === "add" && o.path === "/elements/-" && String(o.value?.id ?? "") === target.id
    ))) {
      out.push(
        finding(
          "gate/target",
          `\u6279\u6CE8\u76EE\u6807\u4E0D\u5B58\u5728\uFF1A${String(target.kind)}/${String(target.id)}`,
          "\u6539\u4E3A\u5DF2\u5B58\u5728\u7684\u5143\u7D20/\u5173\u7CFB/\u89C6\u56FE id"
        )
      );
    }
    if (target.segment !== void 0) {
      if (target.kind !== "relation") {
        out.push(
          finding(
            "gate/segment-kind",
            `segment \u53EA\u80FD\u7528\u4E8E relation \u6279\u6CE8\u76EE\u6807\uFF0C\u5B9E\u9645 kind=${String(target.kind)}`,
            "\u5220\u9664 segment\uFF08\u6574\u8FB9\u6279\u6CE8\uFF09\uFF0C\u6216\u628A\u76EE\u6807\u6539\u4E3A relation"
          )
        );
      } else if (typeof target.segment !== "number" || !Number.isInteger(target.segment) || target.segment < 0) {
        out.push(
          finding(
            "gate/segment",
            `segment \u5FC5\u987B\u662F 0-based \u975E\u8D1F\u6574\u6570\uFF0C\u5B9E\u9645 ${JSON.stringify(target.segment)}`,
            "segment \u4ECE 0 \u5F00\u59CB\uFF08points[0] \u2192 points[1] \u4E3A\u7B2C 0 \u6BB5\uFF09"
          )
        );
      }
    }
  }
  return out;
}

// packages/patch/src/apply.ts
import { readFileSync as readFileSync2, renameSync, unlinkSync, writeFileSync } from "node:fs";

// packages/patch/src/audit.ts
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname as dirname2, join as join3 } from "node:path";
function sha256(s) {
  return createHash("sha256").update(s).digest("hex");
}
function audit(docPath, record) {
  try {
    const dir = join3(dirname2(docPath), ".audit");
    mkdirSync(dir, { recursive: true });
    const day = String(record.at ?? "").slice(0, 10) || "unknown";
    appendFileSync(join3(dir, `apply-${day}.jsonl`), `${JSON.stringify(record)}
`, "utf8");
  } catch {
  }
}

// packages/patch/src/text.ts
var q = (v) => JSON.stringify(v ?? "");
var ID_LINE = /^  - id:\s*"?([^"\s]+)"?\s*$/;
var STATUS_LINE = /^    status:\s*\S+\s*$/;
function annotationYaml(value) {
  const lines = [];
  lines.push(`  - id: ${q(value.id)}`);
  lines.push(`    target: ${JSON.stringify(value.target ?? {})}`);
  lines.push(`    type: ${q(value.type)}`);
  lines.push(`    severity: ${q(value.severity)}`);
  lines.push(`    title: ${q(value.title)}`);
  if (value.body)
    lines.push(`    body: ${q(value.body)}`);
  lines.push(`    status: ${q(value.status)}`);
  lines.push(`    author: ${q(value.author)}`);
  lines.push(`    created: ${q(value.created)}`);
  if (value.ai_hint)
    lines.push(`    ai_hint: ${q(value.ai_hint)}`);
  return lines.join("\n");
}
function appendAnnotations(text, values) {
  if (values.length === 0)
    return text;
  const block = values.map(annotationYaml).join("\n");
  const lines = text.split(/\r?\n/);
  const inline = lines.findIndex((l) => /^annotations:\s*\[\]\s*$/.test(l));
  if (inline >= 0) {
    lines[inline] = "annotations:";
    lines.splice(inline + 1, 0, block);
    return lines.join("\n");
  }
  const idx = lines.findIndex((l) => /^annotations:\s*$/.test(l));
  if (idx < 0) {
    return `${text.replace(/\s+$/, "")}

annotations:
${block}
`;
  }
  let end = idx + 1;
  while (end < lines.length && (lines[end] === "" || /^\s/.test(lines[end]) || /^\s*#/.test(lines[end]))) {
    end++;
  }
  let insertAt = end;
  while (insertAt > idx + 1 && (lines[insertAt - 1] ?? "").trim() === "")
    insertAt--;
  return [...lines.slice(0, insertAt), block, ...lines.slice(insertAt)].join("\n");
}
function replaceAnnotationBlocks(text, edits) {
  if (edits.length === 0)
    return text;
  const lines = text.split(/\r?\n/);
  for (const edit of edits) {
    const start = lines.findIndex((l) => {
      const m = ID_LINE.exec(l);
      return m?.[1] === edit.id;
    });
    if (start < 0)
      continue;
    let end = start + 1;
    while (end < lines.length && !(ID_LINE.test(lines[end]) || /^[A-Za-z_]/.test(lines[end])))
      end++;
    lines.splice(start, end - start, ...annotationYaml(edit.value).split("\n"));
  }
  return lines.join("\n");
}
function removeAnnotationBlocks(text, ids) {
  if (ids.length === 0)
    return text;
  const lines = text.split(/\r?\n/);
  for (const id of ids) {
    const start = lines.findIndex((l) => {
      const m = ID_LINE.exec(l);
      return m?.[1] === id;
    });
    if (start < 0)
      continue;
    let end = start + 1;
    while (end < lines.length && !(ID_LINE.test(lines[end]) || /^[A-Za-z_]/.test(lines[end])))
      end++;
    lines.splice(start, end - start);
  }
  const annIdx = lines.findIndex((l) => /^annotations:\s*$/.test(l));
  if (annIdx >= 0) {
    let hasItem = false;
    for (let i = annIdx + 1; i < lines.length; i++) {
      const l = lines[i];
      if (/^[A-Za-z_]/.test(l))
        break;
      if (/^  - id:/.test(l)) {
        hasItem = true;
        break;
      }
    }
    if (!hasItem) {
      lines[annIdx] = "annotations: []";
    }
  }
  return lines.join("\n");
}
function bumpRev(text) {
  const re = /^(\s+rev:\s*)(\d+)\s*$/m;
  if (!re.test(text))
    return text;
  return text.replace(re, (_m, prefix, n) => `${prefix}${Number(n) + 1}`);
}
function applyStatusChanges(text, changes, by, at) {
  if (changes.length === 0)
    return text;
  const lines = text.split(/\r?\n/);
  for (const c of changes) {
    const start = lines.findIndex((l) => {
      const m = ID_LINE.exec(l);
      return m?.[1] === c.id;
    });
    if (start < 0)
      continue;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      if (/^  - id:/.test(lines[i]) || /^[A-Za-z_]/.test(lines[i])) {
        end = i;
        break;
      }
    }
    let si = -1;
    for (let i = start; i < end; i++) {
      if (STATUS_LINE.test(lines[i])) {
        si = i;
        break;
      }
    }
    if (si < 0)
      continue;
    lines[si] = `    status: ${JSON.stringify(c.status)}`;
    let ui = -1;
    for (let i = start; i < end; i++) {
      if (/^    updated:/.test(lines[i])) {
        ui = i;
        break;
      }
    }
    if (ui < 0) {
      lines.splice(si + 1, 0, `    updated: ${JSON.stringify(at)}`);
      end++;
      ui = si + 1;
    } else {
      lines[ui] = `    updated: ${JSON.stringify(at)}`;
    }
    const closing = c.status === "resolved" || c.status === "wontfix";
    let ri = -1;
    for (let i = start; i < end; i++) {
      if (/^    resolution:/.test(lines[i])) {
        ri = i;
        break;
      }
    }
    if (closing) {
      const line = `    resolution: ${JSON.stringify({ by, at })}`;
      if (ri < 0) {
        lines.splice(ui + 1, 0, line);
        end++;
      } else {
        lines[ri] = line;
      }
    } else if (ri >= 0) {
      lines.splice(ri, 1);
      end--;
    }
  }
  return lines.join("\n");
}
function elementYaml(value) {
  const lines = [];
  lines.push(`  - id: ${value.id}`);
  lines.push(`    kind: ${value.kind}`);
  lines.push(`    name: ${value.name}`);
  if (value.summary)
    lines.push(`    summary: ${value.summary}`);
  if (value.tech)
    lines.push(`    tech: ${value.tech}`);
  if (value.impl_status)
    lines.push(`    impl_status: ${value.impl_status}`);
  if (Array.isArray(value.evidence) && value.evidence.length > 0) {
    lines.push(`    evidence:`);
    for (const ev of value.evidence) {
      lines.push(`      - kind: ${ev.kind}`);
      lines.push(`        path: ${ev.path}`);
      if (ev.lines)
        lines.push(`        lines: "${ev.lines}"`);
    }
  }
  if (value.props && typeof value.props === "object" && Object.keys(value.props).length > 0) {
    lines.push(`    props: ${JSON.stringify(value.props)}`);
  }
  return lines.join("\n");
}
function appendElements(text, values) {
  if (values.length === 0)
    return text;
  const block = values.map(elementYaml).join("\n");
  return insertUnderSection(text, "elements", block);
}
function relationYaml(value) {
  const lines = [];
  lines.push(`  - id: ${value.id}`);
  lines.push(`    kind: ${value.kind}`);
  lines.push(`    from: ${value.from}`);
  lines.push(`    to: ${value.to}`);
  if (value.summary)
    lines.push(`    summary: ${value.summary}`);
  if (value.impl_status)
    lines.push(`    impl_status: ${value.impl_status}`);
  if (value.props && typeof value.props === "object" && Object.keys(value.props).length > 0) {
    lines.push(`    props: ${JSON.stringify(value.props)}`);
  }
  return lines.join("\n");
}
function appendRelations(text, values) {
  if (values.length === 0)
    return text;
  const block = values.map(relationYaml).join("\n");
  return insertUnderSection(text, "relations", block);
}
function insertUnderSection(text, section, block) {
  const lines = text.split(/\r?\n/);
  const idx = lines.findIndex((l) => new RegExp("^" + section + ":\\s*$").test(l));
  if (idx < 0)
    return text;
  let end = idx + 1;
  while (end < lines.length && (lines[end] === "" || /^\s/.test(lines[end]) || /^\s*#/.test(lines[end])))
    end++;
  let insertAt = end;
  while (insertAt > idx + 1 && (lines[insertAt - 1] ?? "").trim() === "")
    insertAt--;
  return [...lines.slice(0, insertAt), block, ...lines.slice(insertAt)].join("\n");
}
function removeNamedBlocks(text, section, ids) {
  if (ids.length === 0)
    return text;
  const lines = text.split(/\r?\n/);
  const sectionIdx = lines.findIndex((l) => new RegExp("^" + section + ":\\s*$").test(l));
  if (sectionIdx < 0)
    return text;
  const removeSet = new Set(ids);
  const out = [];
  let skip = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i >= sectionIdx && /^\s+- id: /.test(line)) {
      const m = line.match(/- id: (\S+)/);
      if (m && removeSet.has(m[1])) {
        skip = true;
        continue;
      }
      skip = false;
    } else if (skip && /^\s+- id: /.test(line)) {
      skip = false;
    } else if (skip && !/^\s/.test(line) && line.trim() !== "" && !/^\s*#/.test(line)) {
      skip = false;
    }
    if (!skip)
      out.push(line);
  }
  return out.join("\n");
}

// packages/patch/src/apply.ts
function applyPatch(docPath, patch, options = {}) {
  const by = options.by ?? "human:you";
  const at = (/* @__PURE__ */ new Date()).toISOString();
  let original;
  try {
    original = readFileSync2(docPath, "utf8");
  } catch (e) {
    return { ok: false, findings: [finding("patch/io", `\u65E0\u6CD5\u8BFB\u53D6 ${docPath}: ${e.message}`)] };
  }
  const parsed = parseDocument(original, docPath);
  if (!parsed.doc)
    return { ok: false, findings: parsed.findings };
  const doc = parsed.doc;
  const current = checkDocument(doc, docPath);
  const currentErrors = current.filter((f) => f.severity === "error");
  if (currentErrors.length > 0) {
    return {
      ok: false,
      findings: [finding("patch/doc-invalid", "\u6587\u6863\u5F53\u524D\u5DF2\u4E0D\u5408\u6CD5\uFF0C\u5148\u4FEE\u6B63\u518D\u5E94\u7528\u8865\u4E01", "\u8FD0\u884C covenant check")]
    };
  }
  if (patch.doc !== doc.id) {
    return {
      ok: false,
      findings: [finding("patch/target", `\u8865\u4E01\u76EE\u6807 ${patch.doc} \u4E0E\u6587\u6863 id ${doc.id} \u4E0D\u4E00\u81F4`)]
    };
  }
  const rev = doc.meta?.rev ?? 0;
  if (patch.base_rev !== rev) {
    return {
      ok: false,
      findings: [
        finding(
          "patch/base-rev",
          `\u8865\u4E01\u57FA\u4E8E rev ${patch.base_rev}\uFF0C\u6587\u6863\u5DF2\u662F rev ${rev}`,
          "\u91CD\u65B0\u5BFC\u51FA\u8865\u4E01\uFF08HTML \u91CC\u518D\u70B9\u4E00\u6B21\u5BFC\u51FA\uFF09"
        )
      ]
    };
  }
  if (!patch.intent || !patch.intent.trim()) {
    return { ok: false, findings: [finding("patch/intent", "\u8865\u4E01\u7F3A\u5C11 intent\uFF08\u65E0\u6CD5\u5BA1\u8BA1\uFF09")] };
  }
  const classified = classifyOps(patch.ops ?? []);
  if (classified.unknown.length > 0) {
    const bad = classified.unknown[0];
    return {
      ok: false,
      findings: [
        finding(
          "patch/op",
          `\u4E0D\u652F\u6301\u7684\u8865\u4E01\u64CD\u4F5C ${bad.op} ${bad.path}`,
          "v0 \u652F\u6301 add /annotations/-\u3001replace /annotations/<id>/status\u3001remove /annotations/<id>"
        )
      ]
    };
  }
  const totalOps = classified.adds.length + classified.statuses.length + classified.removes.length + classified.edits.length;
  let next = appendAnnotations(
    original,
    classified.adds.map((op) => op.value ?? {})
  );
  next = applyStatusChanges(next, classified.statuses, by, at);
  if (classified.elementRemoves.length > 0 || classified.relationRemoves.length > 0) {
    next = removeNamedBlocks(next, "relations", classified.relationRemoves);
    next = removeNamedBlocks(next, "elements", classified.elementRemoves);
  }
  if (classified.elementAdds.length > 0) {
    next = appendElements(next, classified.elementAdds.map((op) => op.value ?? {}));
  }
  if (classified.relationAdds.length > 0) {
    next = appendRelations(next, classified.relationAdds.map((op) => op.value ?? {}));
  }
  next = replaceAnnotationBlocks(next, classified.edits);
  next = removeAnnotationBlocks(next, classified.removes);
  next = bumpRev(next);
  const opsHash = sha256(JSON.stringify(patch.ops));
  const record = {
    at,
    actor: by,
    doc: doc.id,
    base_rev: rev,
    intent: patch.intent,
    ops_sha256: opsHash,
    op_count: totalOps
  };
  if (options.dryRun) {
    return { ok: true, findings: [], newRev: rev + 1, applied: totalOps, rendered: next };
  }
  audit(docPath, { ...record, phase: "intent" });
  const tmp = `${docPath}.tmp-${process.pid}-${Date.now()}`;
  try {
    writeFileSync(tmp, next, "utf8");
    const reparsed = parseDocument(readFileSync2(tmp, "utf8"), tmp);
    if (!reparsed.doc) {
      unlinkSync(tmp);
      return { ok: false, findings: reparsed.findings };
    }
    const after = checkDocument(reparsed.doc, tmp);
    const afterErrors = after.filter((f) => f.severity === "error");
    if (afterErrors.length > 0) {
      unlinkSync(tmp);
      return {
        ok: false,
        findings: [
          finding("patch/would-invalidate", "\u5E94\u7528\u540E\u6587\u6863\u5C06\u4E0D\u5408\u6CD5\uFF0C\u5DF2\u4E2D\u6B62\uFF08\u539F\u6587\u4EF6\u672A\u6539\uFF09"),
          ...afterErrors
        ]
      };
    }
    renameSync(tmp, docPath);
    audit(docPath, { ...record, phase: "commit", new_rev: rev + 1 });
    return { ok: true, findings: after, newRev: rev + 1, applied: totalOps };
  } catch (e) {
    try {
      unlinkSync(tmp);
    } catch {
    }
    return { ok: false, findings: [finding("patch/io", `\u5199\u5165\u5931\u8D25: ${e.message}`)] };
  }
}

// packages/diff/src/index.ts
var json2 = (v) => JSON.stringify(v ?? null);
function mapById(list) {
  return new Map((list ?? []).map((x) => [x.id, x]));
}
function sameConstraints(a, b) {
  return json2(a ?? []) === json2(b ?? []);
}
function diffDocs(left, right) {
  const changes = [];
  const add = (cls, kind, id, detail = "") => {
    changes.push({ class: cls, kind, id, detail });
  };
  if ((left.profile ?? "") !== (right.profile ?? "")) {
    add("breaking", "profile-changed", right.id, `${left.profile} \u2192 ${right.profile}`);
  }
  const elsA = mapById(left.elements);
  const elsB = mapById(right.elements);
  for (const [id, e] of elsB) {
    if (!elsA.has(id))
      add("material", "element-added", id, `${e.kind} ${e.name}`);
  }
  for (const [id, e] of elsA) {
    if (!elsB.has(id)) {
      add("breaking", "element-removed", id, `${e.kind} ${e.name}`);
      continue;
    }
    const f = elsB.get(id);
    if (e.kind !== f.kind)
      add("breaking", "element-kind-changed", id, `${e.kind} \u2192 ${f.kind}`);
    if ((e.tech ?? "") !== (f.tech ?? "")) {
      add("material", "element-tech-changed", id, `${e.tech ?? "\u2014"} \u2192 ${f.tech ?? "\u2014"}`);
    }
    if (e.name !== f.name)
      add("cosmetic", "element-name-changed", id, `${e.name} \u2192 ${f.name}`);
    if ((e.summary ?? "") !== (f.summary ?? ""))
      add("cosmetic", "element-summary-changed", id);
    if (json2(e.tags ?? []) !== json2(f.tags ?? []))
      add("cosmetic", "element-tags-changed", id);
    if (json2(e.props ?? {}) !== json2(f.props ?? {}))
      add("cosmetic", "element-props-changed", id);
    if ((e.parent ?? "") !== (f.parent ?? ""))
      add("breaking", "element-parent-changed", id, `${e.parent ?? "\u2014"} \u2192 ${f.parent ?? "\u2014"}`);
    if (!sameConstraints(e.constraints, f.constraints)) {
      const ca = mapById(e.constraints);
      const cb = mapById(f.constraints);
      for (const [cid] of cb)
        if (!ca.has(cid))
          add("material", "constraint-added", `${id}.${cid}`);
      for (const [cid, c] of ca) {
        if (!cb.has(cid)) {
          add("breaking", "constraint-removed", `${id}.${cid}`, c.text);
          continue;
        }
        if (c.text !== cb.get(cid).text)
          add("material", "constraint-changed", `${id}.${cid}`);
      }
    }
  }
  const relA = mapById(left.relations);
  const relB = mapById(right.relations);
  for (const [id, r] of relB) {
    if (!relA.has(id))
      add("material", "relation-added", id, `${r.from} -${r.kind}-> ${r.to}`);
  }
  for (const [id, r] of relA) {
    if (!relB.has(id)) {
      add("breaking", "relation-removed", id, `${r.from} -${r.kind}-> ${r.to}`);
      continue;
    }
    const s = relB.get(id);
    if (r.kind !== s.kind)
      add("breaking", "relation-kind-changed", id, `${r.kind} \u2192 ${s.kind}`);
    if (r.from !== s.from)
      add("breaking", "relation-from-changed", id, `${r.from} \u2192 ${s.from}`);
    if (r.to !== s.to)
      add("breaking", "relation-to-changed", id, `${r.to} \u2192 ${s.to}`);
    if ((r.summary ?? "") !== (s.summary ?? ""))
      add("cosmetic", "relation-summary-changed", id);
    if (json2(r.props ?? {}) !== json2(s.props ?? {}))
      add("cosmetic", "relation-props-changed", id);
    if ((r.routing ?? "") !== (s.routing ?? ""))
      add("cosmetic", "relation-routing-changed", id);
  }
  const frA = mapById(left.frames);
  const frB = mapById(right.frames);
  for (const [id, f] of frB) {
    if (!frA.has(id))
      add("material", "frame-added", id, f.name);
  }
  for (const [id, f] of frA) {
    if (!frB.has(id)) {
      add("material", "frame-removed", id, f.name);
      continue;
    }
    const g = frB.get(id);
    if (json2([...f.members].sort()) !== json2([...g.members].sort())) {
      add("material", "frame-members-changed", id, `${f.members.join(",")} \u2192 ${g.members.join(",")}`);
    }
    if (f.kind !== g.kind)
      add("breaking", "frame-kind-changed", id, `${f.kind} \u2192 ${g.kind}`);
    if (f.name !== g.name)
      add("cosmetic", "frame-name-changed", id);
  }
  const vA = mapById(left.views);
  const vB = mapById(right.views);
  for (const [id, v] of vB)
    if (!vA.has(id))
      add("cosmetic", "view-added", id, v.title);
  for (const [id, v] of vA) {
    if (!vB.has(id)) {
      add("cosmetic", "view-removed", id, v.title);
      continue;
    }
    const w = vB.get(id);
    if (v.title !== w.title)
      add("cosmetic", "view-title-changed", id);
    if (json2(v.layout ?? {}) !== json2(w.layout ?? {}))
      add("cosmetic", "view-layout-changed", id);
    if (json2(v.present ?? {}) !== json2(w.present ?? {}))
      add("cosmetic", "view-present-changed", id);
    if (json2(v.include ?? {}) !== json2(w.include ?? {}))
      add("material", "view-include-changed", id);
    if (json2(v.exclude ?? {}) !== json2(w.exclude ?? {}))
      add("material", "view-exclude-changed", id);
  }
  const anA = mapById(left.annotations);
  const anB = mapById(right.annotations);
  for (const [id] of anB)
    if (!anA.has(id))
      add("cosmetic", "annotation-added", id);
  for (const [id, a] of anA) {
    const b = anB.get(id);
    if (!b) {
      add("cosmetic", "annotation-removed", id);
      continue;
    }
    if (a.status !== b.status)
      add("cosmetic", "annotation-status-changed", id, `${a.status} \u2192 ${b.status}`);
    if (a.title !== b.title || (a.body ?? "") !== (b.body ?? "")) {
      add("cosmetic", "annotation-content-changed", id);
    }
  }
  if ((left.meta?.title ?? "") !== (right.meta?.title ?? ""))
    add("cosmetic", "meta-title-changed", right.id);
  if ((left.meta?.purpose ?? "") !== (right.meta?.purpose ?? ""))
    add("cosmetic", "meta-purpose-changed", right.id);
  if (json2(left.meta?.non_goals ?? []) !== json2(right.meta?.non_goals ?? [])) {
    add("cosmetic", "meta-non-goals-changed", right.id);
  }
  const order = { breaking: 0, material: 1, cosmetic: 2 };
  changes.sort((x, y) => {
    if (order[x.class] !== order[y.class])
      return order[x.class] - order[y.class];
    if (x.kind !== y.kind)
      return x.kind < y.kind ? -1 : 1;
    if (x.id !== y.id)
      return x.id < y.id ? -1 : 1;
    return 0;
  });
  const summary = { cosmetic: 0, material: 0, breaking: 0 };
  for (const c of changes)
    summary[c.class]++;
  return { changes, summary, needsApproval: summary.breaking > 0 };
}
function formatDiff(result, leftLabel, rightLabel) {
  const lines = [`covenant diff  ${leftLabel} \u2192 ${rightLabel}`];
  if (result.changes.length === 0) {
    lines.push("  \uFF08\u65E0\u8BED\u4E49\u53D8\u66F4\uFF09");
  }
  for (const c of result.changes) {
    lines.push(`  ${c.class.toUpperCase().padEnd(8)} ${c.kind.padEnd(24)} ${c.id}${c.detail ? `  ${c.detail}` : ""}`);
  }
  lines.push(
    `summary: ${result.summary.breaking} breaking, ${result.summary.material} material, ${result.summary.cosmetic} cosmetic`
  );
  if (result.needsApproval)
    lines.push("\u9700\u8981\u4EBA\u5DE5\u6279\u51C6\uFF1A\u5B58\u5728 breaking \u53D8\u66F4");
  return lines.join("\n");
}

// packages/indexer/src/index.ts
import { createHash as createHash2 } from "node:crypto";
import { existsSync as existsSync2, readdirSync, readFileSync as readFileSync3, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join4, relative, sep } from "node:path";
var SKIP_DIRS = /* @__PURE__ */ new Set(["node_modules", "dist", ".git", ".audit", "coverage"]);
function collectSources(root) {
  const out = [];
  const walk = (dir) => {
    if (!existsSync2(dir))
      return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name))
        continue;
      const p = join4(dir, entry.name);
      if (entry.isDirectory()) {
        walk(p);
      } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
        const rel = relative(root, p).split(sep).join("/");
        if (rel.startsWith("packages/") && rel.includes("/src/"))
          out.push(rel);
      }
    }
  };
  walk(join4(root, "packages"));
  const scripts = join4(root, "scripts");
  if (existsSync2(scripts)) {
    for (const entry of readdirSync(scripts, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".mjs")) {
        out.push(`scripts/${entry.name}`);
      }
    }
  }
  return out.sort();
}
function sha2562(text) {
  return createHash2("sha256").update(text).digest("hex");
}
function hashFile(root, rel) {
  return sha2562(readFileSync3(join4(root, rel), "utf8"));
}
function loadIndex(indexPath) {
  if (!existsSync2(indexPath))
    return { entries: [] };
  const data = yaml.load(readFileSync3(indexPath, "utf8"), { schema: yaml.CORE_SCHEMA });
  return { entries: data?.entries ?? [] };
}
var finding2 = (code, message, fixHint) => ({
  code,
  level: "L4",
  severity: "error",
  message,
  fixHint
});
function checkIndex(root, indexPath) {
  const sources = new Set(collectSources(root));
  const index = loadIndex(indexPath);
  const byFile = /* @__PURE__ */ new Map();
  for (const e of index.entries) {
    if (!byFile.has(e.file))
      byFile.set(e.file, []);
    byFile.get(e.file).push(e);
  }
  const out = [];
  for (const src of sources) {
    if (!byFile.has(src)) {
      out.push(finding2("index/missing", `\u7F3A\u5C11 FRAS \u6761\u76EE: ${src}`, "\u5728 arch/index.yaml \u589E\u52A0\u6761\u76EE\u5E76\u586B\u5199 f/r/a/s"));
    }
  }
  for (const [file, list] of byFile) {
    if (!sources.has(file)) {
      out.push(finding2("index/orphan", `\u5B64\u513F\u6761\u76EE\uFF08\u6587\u4EF6\u4E0D\u5B58\u5728\uFF09: ${file}`, "\u5220\u9664\u8BE5\u6761\u76EE"));
      continue;
    }
    if (list.length > 1) {
      out.push(finding2("index/duplicate", `\u540C\u4E00\u6587\u4EF6\u6709 ${list.length} \u6761\u6761\u76EE: ${file}`));
    }
    const actual = hashFile(root, file);
    for (const e of list) {
      if (!e.source_sha256) {
        out.push(finding2("index/stale", `\u6761\u76EE\u7F3A\u5C11 source_sha256: ${file}`, "\u8FD0\u884C covenant index --write"));
      } else if (e.source_sha256 !== actual) {
        out.push(
          finding2("index/stale", `\u6E90\u7801\u5DF2\u53D8\u66F4\u4F46\u6761\u76EE\u672A\u66F4\u65B0\uFF08stale\uFF09: ${file}`, "\u786E\u8BA4 F/R/A/S \u4ECD\u51C6\u786E\u540E\u8FD0\u884C covenant index --write")
        );
      }
    }
  }
  for (const e of index.entries) {
    const f = (e.f ?? "").trim();
    if (!f)
      out.push(finding2("index/empty-f", `FRAS \u6761\u76EE f \u4E3A\u7A7A: ${e.file}`, "\u5199\u4E00\u53E5 60 \u5B57\u4EE5\u5185\u7684\u804C\u8D23"));
    else if (/详见|参见|同上|TODO/.test(f)) {
      out.push(finding2("index/unreadable-f", `FRAS \u6761\u76EE f \u4E0D\u53EF\u72EC\u7ACB\u9605\u8BFB: ${e.file}`, "\u7981\u6B62\u7528'\u8BE6\u89C1/\u53C2\u89C1/\u540C\u4E0A/TODO'\u4EE3\u66FF\u804C\u8D23"));
    } else if (f.length > 60) {
      out.push(finding2("index/long-f", `FRAS \u6761\u76EE f \u8D85\u8FC7 60 \u5B57: ${e.file}`, "\u538B\u7F29\u5230\u4E00\u53E5\u8BDD"));
    }
  }
  return out;
}
function writeIndex(root, indexPath) {
  const index = loadIndex(indexPath);
  const sources = new Set(collectSources(root));
  let updated = 0;
  for (const e of index.entries) {
    if (!sources.has(e.file))
      continue;
    e.source_sha256 = hashFile(root, e.file);
    updated++;
  }
  const present = new Set(index.entries.map((e) => e.file));
  const missing = [...sources].filter((s) => !present.has(s));
  const header = "# FRAS \u7D22\u5F15\uFF1A\u673A\u5668\u53EA\u7EF4\u62A4 source_sha256\uFF1BF/R/A/S \u7531\u4EBA\u6216 Agent \u64B0\u5199\n";
  writeFileSync2(indexPath, header + yaml.dump(index, { lineWidth: 120, noRefs: true }), "utf8");
  return { updated, missing };
}

// packages/ai/src/index.ts
import { randomBytes } from "node:crypto";
var CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function newAnnotationId() {
  const bytes = randomBytes(26);
  let out = "";
  for (const b of bytes)
    out += CROCKFORD[b % 32];
  return `a.${out}`;
}
function buildBrief(doc) {
  const elements = doc.elements ?? [];
  const relations = doc.relations ?? [];
  const annotations = doc.annotations ?? [];
  const open = annotations.filter((a) => a.status === "open" || a.status === "ack");
  const briefAnnotations = open.map((a) => ({
    id: a.id,
    target: a.target,
    severity: a.severity,
    type: a.type,
    title: a.title,
    body: a.body ?? "",
    aiHint: a.ai_hint ?? "",
    status: a.status
  }));
  const questions = [];
  for (const a of briefAnnotations.slice(0, 3)) {
    questions.push(
      `\u9488\u5BF9\u300C${a.title}\u300D\uFF08${a.severity}\uFF09\uFF0C\u5F53\u524D\u8BBE\u8BA1\u53D6\u820D\u662F\u4EC0\u4E48\uFF1F\u79FB\u9664/\u4FEE\u6539\u5B83\u4F1A\u7834\u574F\u54EA\u4E9B\u8C03\u7528\u65B9\uFF1F`
    );
  }
  if (doc.profile === "c4-container@1") {
    const stores = elements.filter((e) => e.kind === "datastore");
    for (const s of stores.slice(0, 1)) {
      questions.push(`\u5B58\u50A8 ${s.name} \u7684\u5907\u4EFD/\u8FC1\u79FB\u7B56\u7565\u5728\u56FE\u91CC\u6CA1\u6709\u4F53\u73B0\uFF0C\u662F\u5426\u9700\u8981\u8865\u4E00\u6761\u7EA6\u675F\uFF1F`);
    }
  }
  if (relations.length === 0)
    questions.push("\u8FD9\u5F20\u56FE\u6CA1\u6709\u4EFB\u4F55\u5173\u7CFB\uFF0C\u662F\u5426\u6F0F\u753B\u4E86\u8C03\u7528/\u4F9D\u8D56\uFF1F");
  if (questions.length === 0)
    questions.push("\u8FD9\u5F20\u56FE\u7684\u5173\u952E\u98CE\u9669\u662F\u4EC0\u4E48\uFF1F\u54EA\u4E9B\u7EA6\u675F\u4EE3\u7801\u63A8\u4E0D\u51FA\u6765\uFF1F");
  return {
    doc: doc.id,
    title: doc.meta?.title ?? doc.id,
    purpose: doc.meta?.purpose ?? "",
    profile: doc.profile,
    rev: doc.meta?.rev ?? 0,
    stats: {
      elements: elements.length,
      relations: relations.length,
      annotations: annotations.length,
      open: open.length
    },
    openAnnotations: briefAnnotations,
    questions: questions.slice(0, 5)
  };
}
function formatBrief(brief) {
  const lines = [];
  lines.push(`# \u8BC4\u5BA1\u7B80\u62A5\uFF1A${brief.title}`);
  lines.push("");
  lines.push(`- \u6587\u6863\uFF1A\`${brief.doc}\`\uFF08${brief.profile}\uFF0Crev ${brief.rev}\uFF09`);
  lines.push(`- \u76EE\u7684\uFF1A${brief.purpose || "\uFF08\u672A\u586B\u5199\uFF09"}`);
  lines.push(
    `- \u89C4\u6A21\uFF1A${brief.stats.elements} \u5143\u7D20 / ${brief.stats.relations} \u5173\u7CFB / ${brief.stats.annotations} \u6279\u6CE8\uFF08${brief.stats.open} \u672A\u51B3\uFF09`
  );
  lines.push("");
  if (brief.openAnnotations.length === 0) {
    lines.push("## \u672A\u51B3\u6279\u6CE8");
    lines.push("");
    lines.push("\uFF08\u65E0\uFF09");
  } else {
    lines.push("## \u672A\u51B3\u6279\u6CE8");
    lines.push("");
    for (const a of brief.openAnnotations) {
      lines.push(`### [${a.severity}] ${a.title}`);
      lines.push("");
      lines.push(`- \u76EE\u6807\uFF1A\`${a.target.kind}/${a.target.id}\`\uFF08${a.type}\uFF09`);
      if (a.body)
        lines.push(`- \u73B0\u8C61\uFF1A${a.body}`);
      if (a.aiHint)
        lines.push(`- **\u4EBA\u7ED9\u7684\u7EA6\u675F\uFF08ai_hint\uFF09**\uFF1A${a.aiHint}`);
      lines.push("");
    }
  }
  lines.push("## \u5F85\u56DE\u7B54\u7684\u95EE\u9898");
  lines.push("");
  for (const q2 of brief.questions)
    lines.push(`- ${q2}`);
  lines.push("");
  lines.push("## \u5199\u56DE\u65B9\u5F0F\uFF08\u4E0D\u8981\u624B\u6539 YAML\uFF09");
  lines.push("");
  lines.push("1. \u751F\u6210\u8865\u4E01\uFF1A`covenant ai annotate <doc> --target <id> --title ... --actor ai:<name> --out p.json`");
  lines.push("2. \u95E8\u7981\uFF1A`covenant patch-check <doc> p.json --actor ai:<name>`");
  lines.push("3. \u843D\u76D8\uFF1A`covenant apply <doc> p.json --by ai:<name>`");
  lines.push("");
  lines.push("> AI \u53EA\u80FD\u65B0\u589E\u6279\u6CE8\uFF1Aauthor \u5FC5\u987B\u662F `ai:*`\uFF0C\u7981\u6B62\u5199 `ai_hint`\uFF0C\u7981\u6B62\u6539\u6279\u6CE8\u72B6\u6001\u3002");
  return lines.join("\n");
}
var finding3 = (code, message, fixHint) => ({
  code,
  level: "L4",
  severity: "error",
  message,
  fixHint
});
function resolveTarget(doc, id) {
  if ((doc.elements ?? []).some((e) => e.id === id))
    return "element";
  if ((doc.relations ?? []).some((r) => r.id === id))
    return "relation";
  if ((doc.frames ?? []).some((f) => f.id === id))
    return "frame";
  if ((doc.views ?? []).some((v) => v.id === id))
    return "view";
  return void 0;
}
function buildAnnotationPatch(options) {
  const findings = [];
  const { doc } = options;
  if (!options.actor.startsWith("ai:")) {
    findings.push(
      finding3("ai/actor", `actor \u5FC5\u987B\u4EE5 ai: \u5F00\u5934\uFF08\u5F53\u524D "${options.actor}"\uFF09`, "AI \u4E0D\u5F97\u4EE5 human:* \u8EAB\u4EFD\u521B\u5EFA\u6279\u6CE8")
    );
  }
  const title = (options.title ?? "").trim();
  if (!title)
    findings.push(finding3("ai/title", "\u6279\u6CE8\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A"));
  const targetKind = resolveTarget(doc, options.targetId);
  if (!targetKind) {
    findings.push(
      finding3("ai/target", `\u6279\u6CE8\u76EE\u6807 "${options.targetId}" \u4E0D\u5B58\u5728`, "\u5148\u7528 covenant ai brief \u6216 read_doc \u67E5\u770B id")
    );
  }
  if (findings.length > 0)
    return { findings, targetKind };
  const op = {
    op: "add",
    path: "/annotations/-",
    value: {
      id: newAnnotationId(),
      target: { kind: targetKind, id: options.targetId },
      type: options.type ?? "risk",
      severity: options.severity ?? "medium",
      title,
      body: (options.body ?? "").trim(),
      status: "open",
      author: options.actor,
      created: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
  return {
    patch: {
      covenant: "0.1",
      doc: doc.id,
      base_rev: doc.meta?.rev ?? 0,
      intent: options.intent ?? `AI \u5BA1\u9605\uFF1A${title}`,
      ops: [op]
    },
    findings: [],
    targetKind
  };
}

// packages/adr/src/index.ts
import { readdirSync as readdirSync2, readFileSync as readFileSync4, statSync as statSync2 } from "node:fs";
import { basename, join as join5 } from "node:path";
var ADR_STATUSES = ["proposed", "accepted", "superseded", "rejected"];
var finding4 = (code, message, fixHint) => ({
  code,
  level: "L4",
  severity: "error",
  message,
  fixHint
});
function parseAdr(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) {
    return { body: text, findings: [finding4("adr/front-matter", "\u7F3A\u5C11 front-matter\uFF08--- \u5305\u88F9\u7684 YAML \u5934\uFF09")] };
  }
  let front;
  try {
    front = yaml.load(m[1], { schema: yaml.CORE_SCHEMA });
  } catch (e) {
    return {
      body: m[2] ?? "",
      findings: [finding4("adr/front-matter", `front-matter \u4E0D\u662F\u5408\u6CD5 YAML\uFF1A${e.message}`)]
    };
  }
  if (!front || typeof front !== "object") {
    return {
      body: m[2] ?? "",
      findings: [finding4("adr/front-matter", "front-matter \u5FC5\u987B\u662F\u6620\u5C04\uFF08key: value\uFF09")]
    };
  }
  return { front, body: m[2] ?? "", findings: [] };
}
function normalizeAdrNumber(value) {
  const raw = String(value);
  const m = /(\d{4})/.exec(raw);
  if (m)
    return m[1];
  const digits = raw.replace(/^0+/, "") || "0";
  return digits.padStart(4, "0");
}
var isStringArray = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
function checkAdr(front, file) {
  const out = [];
  const rawNum = front.adr;
  if (rawNum === void 0)
    out.push(finding4("adr/number", `${file}\uFF1A\u7F3A\u5C11 adr \u7F16\u53F7`));
  else if (typeof rawNum !== "number" && !/^\d{4}$/.test(String(rawNum))) {
    out.push(finding4("adr/number", `${file}\uFF1Aadr \u7F16\u53F7\u5FC5\u987B\u662F 4 \u4F4D\u6570\u5B57\uFF08\u5F53\u524D ${String(rawNum)}\uFF09`));
  }
  const title = front.title;
  if (typeof title !== "string" || title.trim() === "") {
    out.push(finding4("adr/title", `${file}\uFF1Atitle \u5FC5\u586B\u4E14\u975E\u7A7A`));
  }
  const status = front.status;
  if (typeof status !== "string" || !ADR_STATUSES.includes(status)) {
    out.push(
      finding4(
        "adr/status",
        `${file}\uFF1Astatus \u5FC5\u987B\u662F ${ADR_STATUSES.join(" | ")}\uFF08\u5F53\u524D ${String(status)}\uFF09`
      )
    );
  }
  const date = front.date;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    out.push(finding4("adr/date", `${file}\uFF1Adate \u5FC5\u987B\u662F YYYY-MM-DD\uFF08\u5F53\u524D ${String(date)}\uFF09`));
  }
  for (const key of ["deciders", "supersedes", "related"]) {
    const v = front[key];
    if (v !== void 0 && !isStringArray(v)) {
      out.push(finding4("adr/array", `${file}\uFF1A${key} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4`));
    }
  }
  const base = basename(file);
  const m = /^(\d{4})-.+\.md$/.exec(base);
  if (m && rawNum !== void 0) {
    if (m[1] !== normalizeAdrNumber(rawNum)) {
      out.push(
        finding4(
          "adr/filename",
          `${file}\uFF1A\u6587\u4EF6\u540D\u7F16\u53F7 ${m[1]} \u4E0E front-matter \u7F16\u53F7 ${normalizeAdrNumber(rawNum)} \u4E0D\u4E00\u81F4`
        )
      );
    }
  }
  if (status === "superseded") {
    const chain = front.supersedes;
    if (!isStringArray(chain) || chain.length === 0) {
      out.push(finding4("adr/supersedes-chain", `${file}\uFF1Astatus=superseded \u65F6\u5FC5\u987B\u5199 supersedes \u94FE`));
    }
  }
  return out;
}
function checkAdrDir(dir) {
  const files = readdirSync2(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort();
  const records = files.map((f) => {
    const path = join5(dir, f);
    if (!statSync2(path).isFile())
      return { file: path, findings: [] };
    const parsed = parseAdr(readFileSync4(path, "utf8"));
    return {
      file: path,
      front: parsed.front,
      findings: [...parsed.findings, ...parsed.front ? checkAdr(parsed.front, path) : []]
    };
  });
  const findings = records.flatMap((r) => r.findings);
  const numbers = new Set(
    records.filter((r) => r.front && !r.findings.some((f) => f.code === "adr/number" || f.code === "adr/filename")).map((r) => normalizeAdrNumber(r.front.adr))
  );
  for (const r of records) {
    if (!r.front)
      continue;
    const chain = r.front.supersedes;
    if (!isStringArray(chain))
      continue;
    for (const target of chain) {
      if (!numbers.has(normalizeAdrNumber(target))) {
        findings.push(
          finding4(
            "adr/supersedes-target",
            `${r.file}\uFF1Asupersedes \u5F15\u7528\u7684 ${target} \u5728\u76EE\u5F55\u4E2D\u4E0D\u5B58\u5728`
          )
        );
      }
    }
  }
  return { records, findings };
}
function collectAdrRefs(docs) {
  const out = /* @__PURE__ */ new Set();
  for (const doc of docs) {
    for (const link of doc.links ?? []) {
      if (link.kind === "adr")
        out.add(normalizeAdrNumber(link.ref));
    }
    for (const el of doc.elements ?? []) {
      for (const link of el.links ?? []) {
        if (link.kind === "adr")
          out.add(normalizeAdrNumber(link.ref));
      }
    }
  }
  return out;
}
function checkAcceptedAdrReferenced(records, linkedNumbers) {
  const out = [];
  for (const r of records) {
    const front = r.front;
    if (!front || front.status !== "accepted")
      continue;
    const num = normalizeAdrNumber(front.adr);
    if (!linkedNumbers.has(num)) {
      out.push({
        code: "adr/unreferenced",
        level: "L4",
        severity: "warning",
        message: `${r.file}\uFF1Aaccepted \u4F46\u6CA1\u6709\u6587\u6863 links.kind=adr \u5F15\u7528\uFF08${num}\uFF09`,
        fixHint: '\u5728 arch/ \u6216\u793A\u4F8B\u6587\u6863\u6839\u90E8\u52A0 links: [{ kind: adr, ref: "0001" }]'
      });
    }
  }
  return out;
}

// packages/cli/src/edit-flow.ts
import { appendFileSync as appendFileSync2, copyFileSync, mkdirSync as mkdirSync2, readFileSync as readFileSync5, writeFileSync as writeFileSync3 } from "node:fs";
import { basename as basename2, dirname as dirname3, join as join6, relative as relative2, resolve as resolve2 } from "node:path";
import { spawnSync } from "node:child_process";

// packages/editor/src/index.ts
var finding5 = (code, message, fixHint) => ({
  code,
  level: "L4",
  severity: "error",
  message,
  fixHint
});
function parseEdits(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { findings: [finding5("edit/json", `\u7F16\u8F91\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${e.message}`)] };
  }
  if (!data || typeof data !== "object") {
    return { findings: [finding5("edit/json", "\u7F16\u8F91\u6587\u4EF6\u5FC5\u987B\u662F\u5BF9\u8C61")] };
  }
  const obj = data;
  if (!Array.isArray(obj.ops) || obj.ops.length === 0) {
    return { findings: [finding5("edit/ops", "ops \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4")] };
  }
  for (const [i, op] of obj.ops.entries()) {
    const o = op;
    if (o.op !== "set" || typeof o.path !== "string") {
      return { findings: [finding5("edit/op", `ops[${i}] \u53EA\u652F\u6301 {op:"set", path, value}`)] };
    }
  }
  return { edits: data, findings: [] };
}
var EDITABLE_FIELDS = {
  element: ["name", "summary", "tech"],
  relation: ["summary"]
};
function applyEdits(doc, edits) {
  const findings = [];
  const next = JSON.parse(JSON.stringify(doc));
  let changed = 0;
  if (edits.doc && edits.doc !== doc.id) {
    findings.push(
      finding5("edit/doc", `\u7F16\u8F91\u6587\u4EF6 doc="${edits.doc}" \u4E0E\u6587\u6863 id="${doc.id}" \u4E0D\u4E00\u81F4`, "\u786E\u8BA4\u7F16\u8F91\u5BF9\u8C61")
    );
  }
  if (typeof edits.base_rev === "number" && typeof doc.meta?.rev === "number" && edits.base_rev !== doc.meta.rev) {
    findings.push(
      finding5(
        "edit/base-rev",
        `base_rev=${edits.base_rev} \u4E0E\u6587\u6863 rev=${doc.meta.rev} \u4E0D\u4E00\u81F4\uFF08\u6587\u6863\u5DF2\u53D8\u66F4\uFF09`,
        "\u57FA\u4E8E\u6700\u65B0\u7248\u672C\u91CD\u65B0\u5BFC\u51FA\u7F16\u8F91"
      )
    );
  }
  for (const op of edits.ops) {
    const parts = op.path.split("/").filter((p) => p.length > 0);
    if (parts[0] === "elements" || parts[0] === "relations") {
      const kind = parts[0] === "elements" ? "element" : "relation";
      const [, id, field, ...rest] = parts;
      if (!id || !field || rest.length > 0) {
        findings.push(finding5("edit/path", `\u65E0\u6CD5\u89E3\u6790\u8DEF\u5F84 ${op.path}`, "\u5F62\u5982 /elements/<id>/<field>"));
        continue;
      }
      const allowed = EDITABLE_FIELDS[kind];
      if (!allowed.includes(field)) {
        findings.push(
          finding5("edit/field", `${kind}.${field} \u4E0D\u5141\u8BB8\u7F16\u8F91\uFF08\u5141\u8BB8\uFF1A${allowed.join(", ")}\uFF09`)
        );
        continue;
      }
      const list = (kind === "element" ? next.elements : next.relations) ?? [];
      const target = list.find((x) => x.id === id);
      if (!target) {
        findings.push(finding5("edit/target", `${kind} ${id} \u4E0D\u5B58\u5728`));
        continue;
      }
      if (typeof op.value !== "string" || op.value.trim() === "") {
        findings.push(finding5("edit/value", `${op.path} \u7684\u503C\u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32`));
        continue;
      }
      target[field] = op.value.trim();
      changed++;
      continue;
    }
    if (parts[0] === "views" && parts[2] === "layout" && parts[3] === "pins") {
      const [, viewId, , , elementId] = parts;
      if (!viewId || !elementId) {
        findings.push(finding5("edit/path", `\u65E0\u6CD5\u89E3\u6790 pins \u8DEF\u5F84 ${op.path}`));
        continue;
      }
      const view = (next.views ?? []).find((v) => v.id === viewId);
      if (!view) {
        findings.push(finding5("edit/target", `view ${viewId} \u4E0D\u5B58\u5728`));
        continue;
      }
      if (!Array.isArray(op.value) || op.value.length !== 2 || !op.value.every((n) => typeof n === "number")) {
        findings.push(finding5("edit/value", `${op.path} \u7684\u503C\u5FC5\u987B\u662F [x, y] \u6570\u5B57\u5BF9`));
        continue;
      }
      view.layout = view.layout ?? {};
      view.layout.pins = { ...view.layout.pins ?? {}, [elementId]: [op.value[0], op.value[1]] };
      changed++;
      continue;
    }
    findings.push(
      finding5(
        "edit/path",
        `\u4E0D\u652F\u6301\u7684\u7F16\u8F91\u8DEF\u5F84 ${op.path}`,
        "v0 \u652F\u6301 /elements/<id>/{name,summary,tech}\u3001/relations/<id>/summary\u3001/views/<id>/layout/pins/<elementId>"
      )
    );
  }
  if (findings.length > 0)
    return { changed, findings };
  return { doc: next, changed, findings: [] };
}
function serializeDoc(doc, header) {
  const body = yaml.dump(doc, {
    schema: yaml.CORE_SCHEMA,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false
  });
  const prefix = header ?? "# \u7531 covenant edit \u751F\u6210\uFF1A\u5F85\u5BA1\u67E5\u7684\u65B0\u6587\u4EF6\uFF08\u539F\u6587\u4EF6\u672A\u88AB\u4FEE\u6539\uFF09\n";
  return prefix + body;
}
function unifiedDiff(before, after, opts = {}) {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i2 = n - 1; i2 >= 0; i2--) {
    for (let j2 = m - 1; j2 >= 0; j2--) {
      dp[i2][j2] = a[i2] === b[j2] ? dp[i2 + 1][j2 + 1] + 1 : Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
    }
  }
  const lines = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      lines.push({ type: " ", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: "-", text: a[i] });
      i++;
    } else {
      lines.push({ type: "+", text: b[j] });
      j++;
    }
  }
  while (i < n)
    lines.push({ type: "-", text: a[i++] });
  while (j < m)
    lines.push({ type: "+", text: b[j++] });
  const changed = lines.some((l) => l.type !== " ");
  if (!changed)
    return "";
  const ctx = opts.context ?? 3;
  const out = [`--- ${opts.fromLabel ?? "a"}`, `+++ ${opts.toLabel ?? "b"}`];
  const idx = lines.map((l, k) => l.type !== " " ? k : -1).filter((k) => k >= 0);
  let cursor = 0;
  while (cursor < idx.length) {
    const start = Math.max(0, idx[cursor] - ctx);
    let end = Math.min(lines.length - 1, idx[cursor] + ctx);
    let next = cursor + 1;
    while (next < idx.length && idx[next] - ctx <= end + 1) {
      end = Math.min(lines.length - 1, idx[next] + ctx);
      next++;
    }
    const slice = lines.slice(start, end + 1);
    const oldStart = lines.slice(0, start).filter((l) => l.type !== "+").length + 1;
    const newStart = lines.slice(0, start).filter((l) => l.type !== "-").length + 1;
    const oldCount = slice.filter((l) => l.type !== "+").length;
    const newCount = slice.filter((l) => l.type !== "-").length;
    out.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`);
    for (const l of slice)
      out.push(`${l.type}${l.text}`);
    cursor = next;
  }
  return out.join("\n") + "\n";
}

// packages/cli/src/edit-flow.ts
function gitTextDiff(beforePath, afterPath) {
  const rel = (p) => {
    const r = relative2(process.cwd(), p);
    return r === "" ? p : r;
  };
  const result = spawnSync(
    "git",
    [
      "diff",
      "--no-index",
      "--no-color",
      "--src-prefix=a/",
      "--dst-prefix=b/",
      "--",
      rel(beforePath),
      rel(afterPath)
    ],
    { cwd: process.cwd(), encoding: "utf8" }
  );
  if (result.error)
    return null;
  const out = (result.stdout ?? "").trim();
  if (!out)
    return null;
  return `${out}
`;
}
function performEdit(req) {
  const docPath = resolve2(req.docPath);
  let originalText;
  try {
    originalText = readFileSync5(docPath, "utf8");
  } catch (e) {
    return {
      ok: false,
      changed: 0,
      diff: "",
      findings: [],
      message: `\u65E0\u6CD5\u8BFB\u53D6\u6587\u6863: ${e.message}`
    };
  }
  const parsedDoc = parseDocument(originalText, docPath);
  if (!parsedDoc.doc) {
    return { ok: false, changed: 0, diff: "", findings: parsedDoc.findings, message: "\u6587\u6863\u89E3\u6790\u5931\u8D25" };
  }
  const parsedEdits = parseEdits(req.editsText);
  if (!parsedEdits.edits) {
    return { ok: false, changed: 0, diff: "", findings: parsedEdits.findings, message: "\u7F16\u8F91\u6587\u4EF6\u975E\u6CD5" };
  }
  const applied = applyEdits(parsedDoc.doc, parsedEdits.edits);
  if (!applied.doc) {
    return { ok: false, changed: 0, diff: "", findings: applied.findings, message: "\u7F16\u8F91\u65E0\u6CD5\u5E94\u7528" };
  }
  const nextDoc = applied.doc;
  const after = checkDocument(nextDoc, docPath);
  const errors = after.filter((f) => f.severity === "error");
  if (errors.length > 0) {
    return { ok: false, changed: 0, diff: "", findings: errors, message: "\u7F16\u8F91\u540E\u6821\u9A8C\u5931\u8D25\uFF0C\u672A\u5199\u76D8" };
  }
  const actor = req.actor ?? parsedEdits.edits.actor ?? "human:you";
  if (!actor.startsWith("human:")) {
    return {
      ok: false,
      changed: 0,
      diff: "",
      findings: [],
      message: `\u7F16\u8F91\u8BED\u4E49\u53EA\u5141\u8BB8 human actor\uFF08\u5F53\u524D "${actor}"\uFF09`
    };
  }
  if (req.accept)
    nextDoc.meta.rev = (parsedDoc.doc.meta?.rev ?? 0) + 1;
  const text = serializeDoc(nextDoc);
  const out = resolve2(req.outPath ?? docPath.replace(/\.cvn(\.yaml)?$/, ".edited.cvn.yaml"));
  const from = relative2(process.cwd(), docPath);
  const fallback = unifiedDiff(originalText, text, {
    fromLabel: from,
    toLabel: relative2(process.cwd(), req.accept ? docPath : out)
  });
  if (req.accept) {
    const auditDir = join6(dirname3(docPath), ".audit");
    mkdirSync2(auditDir, { recursive: true });
    const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
    const backup = join6(auditDir, `${basename2(docPath)}.${stamp}.bak`);
    copyFileSync(docPath, backup);
    writeFileSync3(docPath, text, "utf8");
    const auditFile = join6(auditDir, `edit-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.jsonl`);
    appendFileSync2(
      auditFile,
      `${JSON.stringify({
        at: (/* @__PURE__ */ new Date()).toISOString(),
        actor,
        doc: nextDoc.id,
        rev: nextDoc.meta.rev,
        ops: parsedEdits.edits.ops,
        backup: relative2(process.cwd(), backup)
      })}
`,
      "utf8"
    );
    const git2 = gitTextDiff(backup, docPath);
    return {
      ok: true,
      changed: applied.changed,
      diff: git2 ?? fallback,
      diffKind: git2 ? "git" : "internal",
      out: docPath,
      backup,
      rev: nextDoc.meta.rev,
      findings: []
    };
  }
  mkdirSync2(dirname3(out), { recursive: true });
  writeFileSync3(out, text, "utf8");
  const git = gitTextDiff(docPath, out);
  return {
    ok: true,
    changed: applied.changed,
    diff: git ?? fallback,
    diffKind: git ? "git" : "internal",
    out,
    findings: []
  };
}

// packages/layout/src/sequence.ts
var BOX_W = 170;
var COL_GAP = 90;
var PAD = 40;
var HEADER_Y = 24;
var HEADER_H = 44;
var ROW_GAP = 46;
function layoutSequence(doc, options = {}) {
  const pool = (doc.elements ?? []).filter(
    (e) => e.kind === "actor" || e.kind === "participant"
  );
  const selected = options.includeIds ? pool.filter((e) => options.includeIds.has(e.id)) : pool;
  const participants = selected.map((e, i) => ({
    id: e.id,
    name: e.name,
    x: PAD + i * (BOX_W + COL_GAP),
    w: BOX_W
  }));
  const byId = new Map(participants.map((p) => [p.id, p]));
  const relations = (doc.relations ?? []).filter((r) => r.kind === "message" || r.kind === "return").filter((r) => !options.includeRelationIds || options.includeRelationIds.has(r.id));
  const firstRow = HEADER_Y + HEADER_H + ROW_GAP;
  const messages = [];
  for (const r of relations) {
    const from = r.from.split(":")[0] ?? r.from;
    const to = r.to.split(":")[0] ?? r.to;
    const fp = byId.get(from);
    const tp = byId.get(to);
    if (!fp || !tp)
      continue;
    const raw = typeof r.props?.kind === "string" ? r.props.kind : "";
    const kind = r.kind === "return" ? "reply" : raw === "async" ? "async" : raw === "reply" ? "reply" : "sync";
    const label = typeof r.props?.label === "string" && r.props.label.trim() !== "" ? String(r.props.label) : r.summary || r.kind;
    messages.push({
      relId: r.id,
      from,
      to,
      fromX: fp.x + fp.w / 2,
      toX: tp.x + tp.w / 2,
      y: firstRow + messages.length * ROW_GAP,
      label,
      kind,
      self: from === to,
      index: messages.length + 1
    });
  }
  const lastY = messages.length > 0 ? messages[messages.length - 1].y : firstRow;
  const width = PAD * 2 + (selected.length > 0 ? selected.length * BOX_W + (selected.length - 1) * COL_GAP : 0);
  return {
    width,
    height: lastY + 70,
    participants,
    messages,
    headerY: HEADER_Y,
    headerH: HEADER_H
  };
}

// packages/layout/src/index.ts
function matchPattern(id, tags, patterns) {
  if (!patterns || patterns.length === 0)
    return true;
  for (const p of patterns) {
    if (p === "*" || p === "**")
      return true;
    if (p.startsWith("tag:")) {
      if ((tags ?? []).includes(p.slice(4)))
        return true;
      continue;
    }
    if (p.endsWith("*")) {
      if (id.startsWith(p.slice(0, -1)))
        return true;
      continue;
    }
    if (id === p)
      return true;
  }
  return false;
}
var excludedBy = (id, tags, patterns) => Boolean(patterns && patterns.length > 0) && matchPattern(id, tags, patterns);
function selectView(doc, view) {
  const elements = doc.elements ?? [];
  const relations = doc.relations ?? [];
  const inc = view?.include ?? {};
  const exc = view?.exclude ?? {};
  const elementIds = elements.filter(
    (e) => matchPattern(e.id, e.tags, inc.elements) && !excludedBy(e.id, e.tags, exc.elements)
  ).map((e) => e.id);
  const selected = new Set(elementIds);
  const relationIds = relations.filter((r) => {
    const from = r.from.split(":")[0] ?? r.from;
    const to = r.to.split(":")[0] ?? r.to;
    if (!selected.has(from) || !selected.has(to))
      return false;
    if (!matchPattern(r.id, void 0, inc.relations))
      return false;
    if (excludedBy(r.id, void 0, exc.relations))
      return false;
    return true;
  }).map((r) => r.id);
  return { elementIds, relationIds };
}
var DEFAULTS = {
  direction: "RIGHT",
  rankGap: 110,
  nodeGap: 46,
  nodeWidth: 190,
  nodeHeight: 74,
  padding: 28
};
var endpoint = (ref) => ref.split(":")[0] ?? ref;
function relationLabelText(rel) {
  const props = rel.props ?? {};
  if (typeof props.label === "string" && props.label.trim() !== "")
    return String(props.label);
  if (rel.kind === "transition") {
    const trigger = typeof props.trigger === "string" ? props.trigger : "";
    const guard = typeof props.guard === "string" ? props.guard : "";
    if (trigger)
      return guard ? `${trigger} [${guard}]` : trigger;
  }
  if (rel.kind === "communicates") {
    const parts = [props.protocol, props.network].filter(
      (v) => typeof v === "string" && v.length > 0
    );
    if (parts.length > 0)
      return parts.join(" \xB7 ");
  }
  if (rel.kind === "relates") {
    const card = props.cardinality;
    if (card?.from && card?.to)
      return `${card.from}:${card.to}`;
  }
  return rel.kind;
}
function estimateTextWidth(text, fontPx = 10.5) {
  let units = 0;
  for (const ch of text)
    units += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.55;
  return units * fontPx;
}
function columnPositions(columns) {
  const pos = /* @__PURE__ */ new Map();
  for (const list of columns.values())
    list.forEach((id, i) => pos.set(id, i));
  return pos;
}
function adjacentEdges(relations, rank) {
  const out = [];
  for (const r of relations) {
    const u = endpoint(r.from);
    const v = endpoint(r.to);
    if (u === v)
      continue;
    const ru = rank.get(u) ?? 0;
    const rv = rank.get(v) ?? 0;
    if (rv - ru !== 1)
      continue;
    out.push({ u, v });
  }
  return out;
}
function crossingCount(columns, edges, rank) {
  const pos = columnPositions(columns);
  const byRank = /* @__PURE__ */ new Map();
  for (const e of edges) {
    const r = rank.get(e.u) ?? 0;
    if (!byRank.has(r))
      byRank.set(r, []);
    byRank.get(r).push([pos.get(e.u) ?? 0, pos.get(e.v) ?? 0]);
  }
  let total = 0;
  for (const group of byRank.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if ((a[0] - b[0]) * (a[1] - b[1]) < 0)
          total++;
      }
    }
  }
  return total;
}
function optimizeColumns(initial, relations, rank, indexOf) {
  const edges = adjacentEdges(relations, rank);
  const preds = /* @__PURE__ */ new Map();
  const succs = /* @__PURE__ */ new Map();
  for (const { u, v } of edges) {
    if (!preds.has(v))
      preds.set(v, []);
    preds.get(v).push(u);
    if (!succs.has(u))
      succs.set(u, []);
    succs.get(u).push(v);
  }
  const snapshot = (m) => new Map([...m].map(([k, v]) => [k, [...v]]));
  let best = snapshot(initial);
  let bestScore = crossingCount(best, edges, rank);
  if (bestScore === 0 || edges.length === 0)
    return best;
  const ranks = [...initial.keys()].sort((a, b) => a - b);
  let cur = snapshot(initial);
  for (let iter = 0; iter < 6 && bestScore > 0; iter++) {
    const down = iter % 2 === 0;
    const order = down ? ranks.slice(1) : [...ranks].reverse().slice(1);
    for (const r of order) {
      const list = cur.get(r);
      if (!list || list.length < 2)
        continue;
      const neighbor = down ? preds : succs;
      const pos = columnPositions(cur);
      const scored = list.map((id) => {
        const nb = (neighbor.get(id) ?? []).filter((x) => pos.has(x));
        const score2 = nb.length ? nb.reduce((s, x) => s + (pos.get(x) ?? 0), 0) / nb.length : pos.get(id) ?? 0;
        return { id, score: score2, docIdx: indexOf.get(id) ?? 0 };
      });
      scored.sort((a, b) => a.score - b.score || a.docIdx - b.docIdx);
      cur.set(r, scored.map((s) => s.id));
    }
    const score = crossingCount(cur, edges, rank);
    if (score < bestScore) {
      bestScore = score;
      best = snapshot(cur);
    }
  }
  return best;
}
function findBackEdges(ids, adj) {
  const state = /* @__PURE__ */ new Map();
  const back = /* @__PURE__ */ new Set();
  for (const id of ids)
    state.set(id, 0);
  for (const start of ids) {
    if (state.get(start) !== 0)
      continue;
    const stack = [{ id: start, i: 0 }];
    state.set(start, 1);
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const next = adj.get(top.id) ?? [];
      if (top.i >= next.length) {
        state.set(top.id, 2);
        stack.pop();
        continue;
      }
      const child = next[top.i++];
      const st = state.get(child) ?? 0;
      if (st === 1) {
        back.add(`${top.id}->${child}`);
      } else if (st === 0) {
        state.set(child, 1);
        stack.push({ id: child, i: 0 });
      }
    }
  }
  return back;
}
function layout(doc, options = {}) {
  const opts = {
    direction: options.direction ?? DEFAULTS.direction,
    rankGap: options.rankGap ?? DEFAULTS.rankGap,
    nodeGap: options.nodeGap ?? DEFAULTS.nodeGap,
    nodeWidth: options.nodeWidth ?? DEFAULTS.nodeWidth,
    nodeHeight: options.nodeHeight ?? DEFAULTS.nodeHeight,
    padding: options.padding ?? DEFAULTS.padding,
    pins: options.pins ?? {},
    includeIds: options.includeIds,
    includeRelationIds: options.includeRelationIds
  };
  const allElements = doc.elements ?? [];
  const include = opts.includeIds ? new Set(opts.includeIds) : null;
  const elements = allElements.filter((e) => !include || include.has(e.id));
  const byId = new Map(elements.map((e) => [e.id, e]));
  const indexOf = new Map(elements.map((e, i) => [e.id, i]));
  const relAllow = opts.includeRelationIds ? new Set(opts.includeRelationIds) : null;
  const relations = (doc.relations ?? []).filter(
    (r) => byId.has(endpoint(r.from)) && byId.has(endpoint(r.to)) && (!relAllow || relAllow.has(r.id))
  );
  const ids = elements.map((e) => e.id);
  const adj = new Map(ids.map((id) => [id, []]));
  for (const r of relations) {
    const u = endpoint(r.from);
    const v = endpoint(r.to);
    if (u !== v)
      adj.get(u).push(v);
  }
  for (const list of adj.values())
    list.sort();
  const back = findBackEdges(ids, adj);
  const indeg = new Map(ids.map((id) => [id, 0]));
  const fwd = new Map(ids.map((id) => [id, []]));
  for (const r of relations) {
    const u = endpoint(r.from);
    const v = endpoint(r.to);
    if (u === v || back.has(`${u}->${v}`))
      continue;
    fwd.get(u).push(v);
    indeg.set(v, (indeg.get(v) ?? 0) + 1);
  }
  const rank = new Map(ids.map((id) => [id, 0]));
  const queue = ids.filter((id) => (indeg.get(id) ?? 0) === 0).sort((a, b) => (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0));
  const processed = [];
  while (queue.length > 0) {
    const u = queue.shift();
    processed.push(u);
    for (const v of (fwd.get(u) ?? []).slice().sort(
      (a, b) => (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0)
    )) {
      rank.set(v, Math.max(rank.get(v) ?? 0, (rank.get(u) ?? 0) + 1));
      indeg.set(v, (indeg.get(v) ?? 1) - 1);
      if ((indeg.get(v) ?? 0) === 0) {
        queue.push(v);
        queue.sort((a, b) => (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0));
      }
    }
  }
  for (const id of ids)
    if (!processed.includes(id))
      rank.set(id, rank.get(id) ?? 0);
  const parentOf = /* @__PURE__ */ new Map();
  for (const e of elements) {
    if (e.parent && byId.has(e.parent))
      parentOf.set(e.id, e.parent);
  }
  if (parentOf.size > 0) {
    for (let iter = 0; iter < elements.length; iter++) {
      let changed = false;
      for (const [child, parent] of parentOf) {
        const want = (rank.get(parent) ?? 0) + 1;
        if ((rank.get(child) ?? 0) < want) {
          rank.set(child, want);
          changed = true;
        }
      }
      if (!changed)
        break;
    }
  }
  const initialColumns = /* @__PURE__ */ new Map();
  for (const id of ids) {
    const r = rank.get(id) ?? 0;
    if (!initialColumns.has(r))
      initialColumns.set(r, []);
    initialColumns.get(r).push(id);
  }
  const columns = optimizeColumns(initialColumns, relations, rank, indexOf);
  const maxRank = Math.max(0, ...[...columns.keys()]);
  const colHeights = /* @__PURE__ */ new Map();
  for (const [r, list] of columns) {
    colHeights.set(r, list.length * opts.nodeHeight + Math.max(0, list.length - 1) * opts.nodeGap);
  }
  const maxColHeight = Math.max(0, ...colHeights.values());
  const horizontal = opts.direction === "RIGHT" || opts.direction === "LEFT";
  const reverse = opts.direction === "LEFT" || opts.direction === "UP";
  const phys = (r) => reverse ? maxRank - r : r;
  const rankOf = (id) => rank.get(id) ?? 0;
  const relSpan = (rel) => Math.abs(rankOf(endpoint(rel.to)) - rankOf(endpoint(rel.from)));
  const longEdges = relations.map((rel) => ({ rel, span: relSpan(rel) })).filter((x) => x.span > 1);
  const CHANNEL_STEP = 10;
  const channelOf = /* @__PURE__ */ new Map();
  longEdges.forEach((x, i) => channelOf.set(x.rel.id, 10 + i * CHANNEL_STEP));
  const channelBand = longEdges.length > 0 ? 10 + (longEdges.length - 1) * CHANNEL_STEP + 20 : 0;
  const padX = opts.padding + (horizontal ? 0 : channelBand);
  const padY = opts.padding + (horizontal ? channelBand : 0);
  const gapSlots = /* @__PURE__ */ new Map();
  const addGapSlot = (gap, slot) => {
    const list = gapSlots.get(gap) ?? [];
    list.push(slot);
    gapSlots.set(gap, list);
  };
  const LANE_STEP = 10;
  const relById = new Map(relations.map((rel) => [rel.id, rel]));
  const gapHalf = /* @__PURE__ */ new Map();
  const relInfos = relations.map((rel) => ({
    rel,
    pf: phys(rankOf(endpoint(rel.from))),
    pt: phys(rankOf(endpoint(rel.to)))
  }));
  for (const info of relInfos) {
    const span = Math.abs(info.pt - info.pf);
    const forward = info.pt > info.pf;
    if (span > 1) {
      addGapSlot(forward ? info.pf : info.pf - 1, { relId: info.rel.id, kind: "long-src" });
      addGapSlot(forward ? info.pt - 1 : info.pt, { relId: info.rel.id, kind: "long-dst" });
    } else if (span === 1) {
      addGapSlot(Math.min(info.pf, info.pt), { relId: info.rel.id, kind: "short" });
    }
  }
  for (const [gap, slots] of gapSlots) {
    slots.sort((u, v) => u.relId.localeCompare(v.relId) || u.kind.localeCompare(v.kind));
    let half = 0;
    for (const s of slots) {
      if (s.kind !== "short")
        continue;
      const rel = relById.get(s.relId);
      if (rel)
        half = Math.max(half, estimateTextWidth(relationLabelText(rel)) / 2);
    }
    if (half > 0)
      gapHalf.set(gap, half);
  }
  const laneStart = (gap) => Math.max(20, (gapHalf.get(gap) ?? 0) + 6);
  const gapSize = /* @__PURE__ */ new Map();
  for (let p = 0; p < maxRank; p++) {
    const n = gapSlots.get(p)?.length ?? 0;
    if (n === 0) {
      gapSize.set(p, opts.rankGap);
      continue;
    }
    const half = gapHalf.get(p) ?? 0;
    const start = laneStart(p);
    const last = start + (n - 1) * LANE_STEP;
    gapSize.set(
      p,
      Math.max(opts.rankGap, 52 + (n - 1) * LANE_STEP, last + half + 18, start + half + 18)
    );
  }
  const axisAt = /* @__PURE__ */ new Map();
  {
    let cur = 0;
    for (let p = 0; p <= maxRank; p++) {
      axisAt.set(p, cur);
      if (p < maxRank) {
        cur += (horizontal ? opts.nodeWidth : opts.nodeHeight) + gapSize.get(p);
      }
    }
  }
  const raw = {};
  for (const [r, list] of columns) {
    const pos = phys(r);
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      const w = opts.nodeWidth;
      const h = opts.nodeHeight;
      if (horizontal) {
        const colX = axisAt.get(pos);
        const colH = colHeights.get(r) ?? 0;
        const y = (maxColHeight - colH) / 2 + i * (h + opts.nodeGap);
        raw[id] = { x: colX, y, w, h };
      } else {
        const colY = axisAt.get(pos);
        const colW = list.length * w + Math.max(0, list.length - 1) * opts.nodeGap;
        const x = (maxColHeight - colW) / 2 + i * (w + opts.nodeGap);
        raw[id] = { x, y: colY, w, h };
      }
    }
  }
  for (const [id, [px, py]] of Object.entries(opts.pins ?? {})) {
    if (raw[id])
      raw[id] = { ...raw[id], x: px, y: py };
  }
  const minX = Math.min(...Object.values(raw).map((r) => r.x), 0);
  const minY = Math.min(...Object.values(raw).map((r) => r.y), 0);
  const nodes = {};
  for (const [id, r] of Object.entries(raw)) {
    nodes[id] = { ...r, x: r.x - minX + padX, y: r.y - minY + padY };
  }
  const PORT_GAP = 16;
  const PORT_PAD = 12;
  const centerOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const specs = [];
  for (const rel of relations) {
    const fromId = endpoint(rel.from);
    const toId = endpoint(rel.to);
    const channel = channelOf.get(rel.id);
    const pf = phys(rankOf(fromId));
    const pt = phys(rankOf(toId));
    let fromSide;
    let toSide;
    if (horizontal) {
      if (pt === pf) {
        fromSide = "right";
        toSide = "right";
      } else {
        const toRight = pt > pf;
        fromSide = toRight ? "right" : "left";
        toSide = toRight ? "left" : "right";
      }
    } else if (pt === pf) {
      fromSide = "bottom";
      toSide = "bottom";
    } else {
      const toDown = pt > pf;
      fromSide = toDown ? "bottom" : "top";
      toSide = toDown ? "top" : "bottom";
    }
    specs.push({ rel, fromId, toId, fromSide, toSide, channel });
  }
  const needs = /* @__PURE__ */ new Map();
  const addNeed = (id, side, need) => {
    const k = `${id}|${side}`;
    const list = needs.get(k) ?? [];
    list.push(need);
    needs.set(k, list);
  };
  for (const s of specs) {
    addNeed(s.fromId, s.fromSide, { rel: s.rel, end: "from", other: s.toId });
    addNeed(s.toId, s.toSide, { rel: s.rel, end: "to", other: s.fromId });
  }
  for (const [id, r] of Object.entries(nodes)) {
    let growW = 0;
    let growH = 0;
    for (const side of ["left", "right", "top", "bottom"]) {
      const list = needs.get(`${id}|${side}`);
      if (!list || list.length < 2)
        continue;
      const needLen = (list.length - 1) * PORT_GAP + 2 * PORT_PAD;
      const len = side === "left" || side === "right" ? r.h : r.w;
      if (needLen <= len)
        continue;
      const delta = needLen - len;
      if (side === "left" || side === "right")
        growH = Math.max(growH, delta);
      else
        growW = Math.max(growW, delta);
    }
    if (growW > 0 || growH > 0) {
      nodes[id] = { x: r.x - growW / 2, y: r.y - growH / 2, w: r.w + growW, h: r.h + growH };
    }
  }
  const pinnedIds = new Set(Object.keys(opts.pins ?? {}));
  const physCols = /* @__PURE__ */ new Map();
  for (const id of Object.keys(nodes)) {
    const p = phys(rankOf(id));
    const list = physCols.get(p) ?? [];
    list.push(id);
    physCols.set(p, list);
  }
  for (const list of physCols.values()) {
    if (horizontal)
      list.sort((a, b) => nodes[a].y - nodes[b].y || nodes[a].x - nodes[b].x);
    else
      list.sort((a, b) => nodes[a].x - nodes[b].x || nodes[a].y - nodes[b].y);
    let cursor = -Infinity;
    for (const id of list) {
      const r = nodes[id];
      if (horizontal) {
        const y = pinnedIds.has(id) ? r.y : Math.max(r.y, cursor);
        nodes[id] = { ...r, y };
        cursor = Math.max(cursor, y + r.h + opts.nodeGap);
      } else {
        const x = pinnedIds.has(id) ? r.x : Math.max(r.x, cursor);
        nodes[id] = { ...r, x };
        cursor = Math.max(cursor, x + r.w + opts.nodeGap);
      }
    }
  }
  const nodeRows = /* @__PURE__ */ new Map();
  for (const [id, r] of Object.entries(nodes)) {
    const p = phys(rankOf(id));
    const g = nodeRows.get(p) ?? { lo: Infinity, hi: -Infinity };
    g.lo = Math.min(g.lo, horizontal ? r.x : r.y);
    g.hi = Math.max(g.hi, horizontal ? r.x + r.w : r.y + r.h);
    nodeRows.set(p, g);
  }
  const laneAt = /* @__PURE__ */ new Map();
  for (const [gap, slots] of gapSlots) {
    const a = nodeRows.get(gap);
    const b = nodeRows.get(gap + 1);
    if (!a || !b)
      continue;
    slots.forEach(
      (slot, i) => laneAt.set(`${slot.relId}|${slot.kind}`, a.hi + laneStart(gap) + i * LANE_STEP)
    );
  }
  const portOf = /* @__PURE__ */ new Map();
  for (const [id, r] of Object.entries(nodes)) {
    for (const side of ["left", "right", "top", "bottom"]) {
      const list = needs.get(`${id}|${side}`);
      if (!list)
        continue;
      const key = (n) => side === "left" || side === "right" ? centerOf(nodes[n.other]).y : centerOf(nodes[n.other]).x;
      const sorted = [...list].sort(
        (p, q2) => key(p) - key(q2) || p.rel.id.localeCompare(q2.rel.id)
      );
      const center = side === "left" || side === "right" ? r.y + r.h / 2 : r.x + r.w / 2;
      const fixed = side === "left" ? r.x : side === "right" ? r.x + r.w : side === "top" ? r.y : r.y + r.h;
      for (let i = 0; i < sorted.length; i++) {
        const along = center + (i - (sorted.length - 1) / 2) * PORT_GAP;
        const point = side === "left" || side === "right" ? { x: fixed, y: along } : { x: along, y: fixed };
        portOf.set(`${sorted[i].rel.id}|${sorted[i].end}`, point);
      }
    }
  }
  const edges = [];
  const longIndex = new Map(longEdges.map((x, i) => [x.rel.id, i]));
  for (const s of specs) {
    const start = portOf.get(`${s.rel.id}|from`);
    const end = portOf.get(`${s.rel.id}|to`);
    if (s.channel !== void 0) {
      const srcLane = laneAt.get(`${s.rel.id}|long-src`);
      const dstLane = laneAt.get(`${s.rel.id}|long-dst`);
      const pts = horizontal ? [
        start,
        { x: srcLane ?? start.x, y: start.y },
        { x: srcLane ?? start.x, y: s.channel },
        { x: dstLane ?? end.x, y: s.channel },
        { x: dstLane ?? end.x, y: end.y },
        end
      ] : [
        start,
        { x: start.x, y: srcLane ?? start.y },
        { x: s.channel, y: srcLane ?? start.y },
        { x: s.channel, y: dstLane ?? end.y },
        { x: end.x, y: dstLane ?? end.y },
        end
      ];
      const points2 = dedupe(pts);
      edges.push({
        id: s.rel.id,
        from: s.rel.from,
        to: s.rel.to,
        points: points2,
        segmentCount: points2.length - 1,
        lane: longIndex.get(s.rel.id) ?? 0,
        labelSegment: horizontal ? [2, 3] : [1, 2]
      });
      continue;
    }
    const slot = laneAt.get(`${s.rel.id}|short`);
    const nf = s.fromSide === "right" ? 1 : s.fromSide === "left" ? -1 : 0;
    const nt = s.toSide === "right" ? 1 : s.toSide === "left" ? -1 : 0;
    const nfV = s.fromSide === "bottom" ? 1 : s.fromSide === "top" ? -1 : 0;
    const ntV = s.toSide === "bottom" ? 1 : s.toSide === "top" ? -1 : 0;
    let lane = 0;
    if (slot !== void 0 && horizontal && nf !== 0 && nt !== 0) {
      const center = (start.x + nf * ROUTE_STUB + end.x + nt * ROUTE_STUB) / 2;
      lane = (slot - center) / 14;
    } else if (slot !== void 0 && !horizontal && nfV !== 0 && ntV !== 0) {
      const center = (start.y + nfV * ROUTE_STUB + end.y + ntV * ROUTE_STUB) / 2;
      lane = (slot - center) / 14;
    }
    const points = clearPath(routePorts(start, end, s.fromSide, s.toSide, lane), nodes, s.fromId, s.toId);
    edges.push({
      id: s.rel.id,
      from: s.rel.from,
      to: s.rel.to,
      points,
      segmentCount: points.length - 1,
      lane
    });
  }
  const maxX = Math.max(...Object.values(nodes).map((r) => r.x + r.w), 0);
  const maxY = Math.max(...Object.values(nodes).map((r) => r.y + r.h), 0);
  return {
    nodes,
    edges,
    width: Math.ceil(maxX + (horizontal ? padX : opts.padding)),
    height: Math.ceil(maxY + (horizontal ? opts.padding : padY)),
    ranks: Object.fromEntries(rank)
  };
}
var ROUTE_STUB = 20;
var ROUTE_MARGIN = 12;
function sideNormal(side) {
  if (side === "left")
    return { x: -1, y: 0 };
  if (side === "right")
    return { x: 1, y: 0 };
  if (side === "top")
    return { x: 0, y: -1 };
  return { x: 0, y: 1 };
}
function dedupe(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || Math.abs(last.x - p.x) > 0.01 || Math.abs(last.y - p.y) > 0.01)
      out.push(p);
  }
  return out;
}
function segmentMidpoint(points, k) {
  if (points.length === 0)
    return { x: 0, y: 0 };
  if (points.length === 1)
    return { x: points[0].x, y: points[0].y };
  const i = Math.max(0, Math.min(points.length - 2, Math.floor(k)));
  const a = points[i];
  const b = points[i + 1];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function routePorts(start, end, fromSide, toSide, lane = 0) {
  const nf = sideNormal(fromSide);
  const nt = sideNormal(toSide);
  const p1 = { x: start.x + nf.x * ROUTE_STUB, y: start.y + nf.y * ROUTE_STUB };
  const p2 = { x: end.x + nt.x * ROUTE_STUB, y: end.y + nt.y * ROUTE_STUB };
  const horizFrom = fromSide === "left" || fromSide === "right";
  const horizTo = toSide === "left" || toSide === "right";
  const mid = [];
  if (horizFrom && horizTo) {
    const midX = (p1.x + p2.x) / 2 + lane * 14;
    mid.push({ x: midX, y: p1.y }, { x: midX, y: p2.y });
  } else if (!horizFrom && !horizTo) {
    const midY = (p1.y + p2.y) / 2 + lane * 14;
    mid.push({ x: p1.x, y: midY }, { x: p2.x, y: midY });
  } else if (horizFrom) {
    mid.push({ x: p2.x, y: p1.y });
  } else {
    mid.push({ x: p1.x, y: p2.y });
  }
  return dedupe([start, p1, ...mid, p2, end]);
}
function clearPath(points, nodes, fromId, toId, margin = ROUTE_MARGIN) {
  const pts = points.map((p) => ({ ...p }));
  const obstacles = Object.entries(nodes).filter(([id]) => id !== fromId && id !== toId);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 2; i < pts.length - 3; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const horizontal = Math.abs(a.y - b.y) < 0.01;
      const vertical = Math.abs(a.x - b.x) < 0.01;
      if (!horizontal && !vertical)
        continue;
      for (const [, r] of obstacles) {
        if (horizontal) {
          const x0 = Math.min(a.x, b.x);
          const x1 = Math.max(a.x, b.x);
          if (x1 < r.x - margin || x0 > r.x + r.w + margin)
            continue;
          if (a.y <= r.y - margin || a.y >= r.y + r.h + margin)
            continue;
          const top = r.y - margin;
          const bottom = r.y + r.h + margin;
          const next = Math.abs(a.y - top) <= Math.abs(a.y - bottom) ? top : bottom;
          a.y = next;
          b.y = next;
        } else {
          const y0 = Math.min(a.y, b.y);
          const y1 = Math.max(a.y, b.y);
          if (y1 < r.y - margin || y0 > r.y + r.h + margin)
            continue;
          if (a.x <= r.x - margin || a.x >= r.x + r.w + margin)
            continue;
          const left = r.x - margin;
          const right = r.x + r.w + margin;
          const next = Math.abs(a.x - left) <= Math.abs(a.x - right) ? left : right;
          a.x = next;
          b.x = next;
        }
      }
    }
  }
  return dedupe(pts);
}

// packages/render/src/viewer.css.ts
var CSS = `
:root{--bg:#f8fafc;--panel:#fff;--ink:#0f172a;--muted:#64748b;--line:#cbd5e1;--accent:#2563eb;--danger:#dc2626}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:var(--ink);background:var(--bg);display:flex;flex-direction:column;overflow:hidden}
header{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--panel);border-bottom:1px solid var(--line);flex:0 0 auto}
header h1{font-size:15px;margin:0;font-weight:650;white-space:nowrap}
header .sub{color:var(--muted);font-size:12px;white-space:nowrap}
header .sp{flex:1}
header button{font:inherit;font-size:12px;padding:5px 9px;border-radius:6px;border:1px solid var(--line);background:#fff;cursor:pointer;color:var(--ink)}
header button.pri{background:var(--accent);color:#fff;border-color:var(--accent)}
#zoom{display:flex;align-items:center;gap:4px}
#zoom-label{min-width:42px;text-align:center;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
#shell{display:flex;flex:1;min-height:0}
#views{width:224px;flex:0 0 224px;display:flex;flex-direction:column;gap:4px;padding:8px;background:var(--panel);border-right:1px solid var(--line);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin}
#views button{display:block;width:100%;text-align:left;white-space:normal;word-break:break-word;font:inherit;font-size:12.5px;line-height:1.35;padding:7px 9px;border:1px solid transparent;border-radius:7px;background:transparent;cursor:pointer;color:var(--ink)}
#views button:hover{background:#f1f5f9}
#views button.on{background:#dbeafe;border-color:var(--accent);color:var(--accent);font-weight:600}
#views button.views-doc{padding-left:16px}
.views-group{margin:0 0 10px}
.views-group:last-child{margin-bottom:0}
.views-group-title{font-size:11px;font-weight:600;color:#94a3b8;padding:3px 9px 5px;letter-spacing:.03em;user-select:none;-webkit-user-select:none}
.views-group.on>.views-group-title{color:var(--accent)}
body.nav-collapsed #views{display:none}
main{position:relative;flex:1;min-height:0;overflow:hidden}
#stage-wrap{position:absolute;inset:0;overflow:hidden;cursor:grab;touch-action:none}
#stage-wrap.dragging{cursor:grabbing}
#stage{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.doc svg{display:block;background:#fff;border:1px solid var(--line);border-radius:10px}
#tip{position:absolute;left:12px;bottom:10px;z-index:5;background:rgba(255,255,255,.92);border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:11.5px;color:var(--muted);pointer-events:none}
#inspector{position:absolute;left:16px;top:16px;z-index:20;width:360px;max-width:calc(100vw - 24px);max-height:calc(100% - 24px);display:flex;flex-direction:column;overflow:hidden;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 14px 36px rgba(15,23,42,.2)}
#inspector[hidden]{display:none}
.insp-head{display:flex;align-items:center;gap:6px;flex:0 0 38px;height:38px;padding:0 10px;background:linear-gradient(#f8fafc,#f1f5f9);border-bottom:1px solid var(--line);border-radius:10px 10px 0 0;cursor:grab;user-select:none;-webkit-user-select:none}
.insp-body{flex:1;min-height:0;overflow:auto;padding:10px 14px 14px}
.insp-head:active{cursor:grabbing}
.insp-head .hint{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569}
.grip{width:14px;height:16px;flex:0 0 14px;background-image:radial-gradient(#94a3b8 1px,transparent 1.3px);background-size:5px 5px;opacity:.75}
.insp-head .insp-actions{margin-left:auto}
.insp-close{border:0;background:transparent;font-size:17px;line-height:1;cursor:pointer;color:var(--muted);padding:2px 4px}
.insp-close:hover{color:var(--ink)}
.pin-btn{border:1px solid var(--line);background:#fff;border-radius:6px;font-size:13px;line-height:1;padding:2px 7px;cursor:pointer;opacity:.55;filter:grayscale(1);transition:all .12s}
.pin-btn:hover{opacity:.85;filter:grayscale(.4)}
.pin-btn.on{background:#dbeafe;border-color:var(--accent);opacity:1;filter:none;transform:rotate(-30deg);box-shadow:0 0 0 2px #bfdbfe}
.pin-btn.on::after{content:"\u25CF";font-size:7px;color:var(--accent);margin-left:2px}
.del-ann{float:right;border:1px solid var(--line);background:#fff;border-radius:6px;font-size:12px;line-height:1;padding:2px 6px;cursor:pointer;color:#b91c1c}
.del-ann:hover{background:#fee2e2}
.edit-ann{font-size:12px;padding:2px 8px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;margin-right:6px}
.anns li.editing{background:#eff6ff;border-color:#bfdbfe}
.edit-form{border-color:#bfdbfe;background:#f8fafc}
.edit-head{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;z-index:1;background:#f8fafc;padding:2px 0 4px}
.edit-head h3{margin:0}
.edit-actions{display:flex;gap:6px;align-items:center}
.edit-head .ann-save{font-size:12px;padding:3px 12px;border:1px solid #2563eb;border-radius:6px;background:#2563eb;color:#fff;cursor:pointer;font-weight:600}
.edit-head .ann-save:hover{background:#1d4ed8}
.edit-head .ann-cancel{font-size:12px;padding:3px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;color:#475569}
.edit-head .ann-cancel:hover{background:#f1f5f9}
.trash{margin-top:10px;border:1px dashed var(--line);border-radius:8px;background:#fafafa}
.trash summary{cursor:pointer;padding:6px 10px;font-size:12px;color:#64748b;user-select:none;list-style:none}
.trash summary::before{content:"\u25B8 ";font-size:10px}
.trash[open] summary::before{content:"\u25BE "}
.trash summary:hover{color:#334155;background:#f1f5f9;border-radius:6px}
.trash .anns{padding:0 10px 8px}
.trash .anns li{display:flex;justify-content:space-between;gap:8px;align-items:center}
.trash-restore{font-size:12px;padding:2px 8px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer}
#toast.undoable{pointer-events:auto;display:flex;gap:10px;align-items:center}
#toast button{border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;border-radius:6px;padding:2px 8px;cursor:pointer;font:inherit;font-size:12px}
h3{font-size:13px;margin:0 0 8px}
.hint{color:var(--muted);font-size:12px}
.meta{color:var(--muted);font-size:12px;margin-bottom:10px}
.kv{font-size:12.5px;margin:2px 0}
.kv b{color:var(--muted);font-weight:500;display:inline-block;min-width:52px}
ul.anns{list-style:none;margin:10px 0 0;padding:0}
ul.anns li{border:1px solid var(--line);border-radius:8px;padding:9px 10px;margin-bottom:8px}
.chip{display:inline-block;padding:1px 6px;border-radius:999px;font-size:11px;color:#fff;margin-right:4px}
.chip.low{background:#94a3b8}.chip.medium{background:#d97706}.chip.high{background:var(--danger)}.chip.blocker{background:#7f1d1d}
.chip.type{background:#e2e8f0;color:#334155}
.ann-title{font-weight:600;font-size:12.5px;margin:3px 0}
.ann-body{font-size:12px;color:#334155;white-space:pre-wrap}
.ann-hint{margin-top:6px;padding:6px 8px;border-left:3px solid var(--accent);background:#dbeafe;font-size:12px;border-radius:0 4px 4px 0;white-space:pre-wrap}
.form{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}
.form label{display:block;font-size:12px;color:var(--muted);margin:8px 0 4px}
.form input,.form textarea,.form select{width:100%;font:inherit;font-size:12.5px;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink)}
.form textarea{resize:vertical;min-height:52px}
.form .row{display:flex;gap:8px}
.form .row>div{flex:1}
.form button{margin-top:10px;width:100%;font:inherit;font-size:13px;padding:8px;border-radius:6px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer}
footer{flex:0 0 auto;padding:5px 14px;border-top:1px solid var(--line);background:var(--panel);color:var(--muted);font-size:11.5px;display:flex;gap:16px}
.node,.edge{cursor:pointer}
.node:hover rect,.node:hover polygon,.node:hover ellipse{stroke:var(--accent);stroke-width:2.5}
.node.sel rect,.node.sel polygon,.node.sel ellipse{stroke:var(--accent);stroke-width:2.5}
.edge:hover path{stroke:var(--accent)}
.acts{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap}
.acts button{font:inherit;font-size:11.5px;padding:4px 9px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer}
.acts button:hover{border-color:var(--accent);color:var(--accent)}
#stage-wrap,header,#views,footer,#tip{user-select:none;-webkit-user-select:none}
svg text{user-select:none}
.editing .node{cursor:move}
#inspector,#inspector input,#inspector textarea,#inspector select{user-select:text}
.insp-actions{display:flex;gap:6px;align-items:center}
.copy-btn{font:inherit;font-size:11.5px;padding:3px 8px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;color:var(--ink)}
.copy-btn:hover{border-color:var(--accent);color:var(--accent)}
.verify-top-btn{font:inherit;font-size:12px;padding:2px 7px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;color:#16a34a;font-weight:600}
.verify-top-btn.on{background:#16a34a;border-color:#16a34a;color:#fff}
.verify-top-btn:not(.on){opacity:.55}
.verify-top-btn:not(.on):hover{opacity:1;border-color:#16a34a}
#toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(8px);background:#0f172a;color:#fff;padding:7px 14px;border-radius:8px;font-size:12.5px;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s;z-index:50}
#toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
.edit-box{margin-top:12px;border-top:1px dashed var(--line);padding-top:10px}
.edit-box label{display:block;font-size:12px;color:var(--muted);margin:7px 0 3px}
.edit-box input,.edit-box textarea{width:100%;font:inherit;font-size:12.5px;padding:5px 8px;border:1px solid var(--line);border-radius:6px}
.edit-box textarea{min-height:46px;resize:vertical}
.edit-box .row{display:flex;gap:8px}
.edit-box .row>div{flex:1}
.edit-box button{margin-top:9px;width:100%;font:inherit;font-size:12.5px;padding:7px;border-radius:6px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer}
/* \u2014\u2014 \u591A\u5C0F\u7A97 / \u540C\u8272\u5F15\u5BFC\u7EBF / \u5F69\u8272\u951A\u70B9\u9AD8\u4EAE / \u6298\u53E0\u8868\u5355 \u2014\u2014 */
.cvn-win{position:absolute;left:16px;top:16px;z-index:20;width:360px;max-width:calc(100vw - 24px);max-height:calc(100% - 24px);display:flex;flex-direction:column;overflow:hidden;background:var(--panel);border:2px solid var(--line);border-radius:10px;box-shadow:0 14px 36px rgba(15,23,42,.2)}
.cvn-win[hidden]{display:none}
.cvn-win,.cvn-win input,.cvn-win textarea,.cvn-win select{user-select:text}
.cvn-win .insp-head{border-bottom-width:2px;border-bottom-style:solid}
.win-dot{width:9px;height:9px;border-radius:50%;flex:0 0 9px;box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(15,23,42,.12)}
#insp-guides{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:15}
#insp-guides[hidden]{display:none}
#insp-guides line{stroke-width:1.5;stroke-dasharray:5 4;stroke-opacity:.85}
.node.hl rect,.node.hl polygon,.node.hl ellipse,.edge.hl path{stroke:var(--hl)!important;stroke-width:2.5!important}
.ann-form{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}
.ann-form-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ann-form-toggle{display:flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:600;padding:4px 0;border:0;background:transparent;color:#334155;cursor:pointer;text-align:left;flex:1}
.ann-form-toggle:hover{border-color:var(--accent);color:var(--accent)}
.ann-form-chev{font-size:11px;color:var(--muted);width:10px;display:inline-block}
.ann-form-actions{display:flex;gap:6px;align-items:center}
.f-submit-btn{font:inherit;font-size:12px;font-weight:600;padding:3px 12px;border:1px solid #2563eb;border-radius:6px;background:#2563eb;color:#fff;cursor:pointer;white-space:nowrap}
.f-submit-btn:hover{background:#1d4ed8}
.f-cancel-btn{font:inherit;font-size:12px;padding:3px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;color:#64748b;white-space:nowrap}
.f-cancel-btn:hover{background:#f1f5f9}
.ann-form-body{margin-top:8px}
.ann-form-body[hidden]{display:none}
/* \u8FD0\u884C\u65F6\u591A\u6BB5\u70ED\u533A\uFF1A\u6C38\u8FDC\u900F\u660E\u3001\u4E0D\u5403 hover/\u5F69\u8272\u9AD8\u4EAE\u7684\u8DEF\u5F84\u6837\u5F0F\uFF0C\u53EA\u8D1F\u8D23\u547D\u4E2D */
.edge path.seg-hit{stroke:transparent!important;stroke-width:10px!important;stroke-opacity:1!important}
.whole-edge-box{margin-top:10px;border:1px dashed var(--line);border-radius:8px;padding:8px;background:#fafafa}
.whole-edge-box>button{font:inherit;font-size:12px;padding:3px 9px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;color:#334155}
.whole-edge-box>button:hover{border-color:var(--accent);color:var(--accent)}
.whole-edge-body{margin-top:8px}
.whole-edge-body[hidden]{display:none}
.whole-edge-actions{margin-top:6px}
/* \u5B9E\u73B0\u72B6\u6001 chip\uFF08implemented \u7070 / partial \u84DD / planned \u7425\u73C0 / not_connected \u7070 / unknown \u7425\u73C0\uFF09 */
.impl-chip{display:inline-block;padding:1px 7px;border-radius:999px;font-size:11px;line-height:1.6;border:1px solid transparent;font-weight:600}
.impl-implemented{background:#f1f5f9;color:#475569;border-color:#e2e8f0}
.impl-partial{background:#dbeafe;color:#1d4ed8;border-color:#bfdbfe}
.impl-planned{background:#fef3c7;color:#b45309;border-color:#fde68a}
.impl-not_connected{background:#f8fafc;color:#94a3b8;border-color:#e2e8f0}
.impl-unknown{background:#fffbeb;color:#b45309;border-color:#fde68a}
.impl-note{font-size:11px;color:var(--muted);margin-left:4px}
/* \u7ED3\u6784\u5316\u8BC1\u636E\u5217\u8868\uFF08\u4E0D\u753B\u8FDB SVG\uFF09 */
.evidence{list-style:none;margin:8px 0 0;padding:0}
.evidence li{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:3px 0;border-bottom:1px dashed #eef2f7}
.evidence li:last-child{border-bottom:0}
.ev-kind{flex:0 0 auto;font-size:10px;padding:0 5px;border-radius:4px;background:#e2e8f0;color:#475569}
.ev-kind.ev-code{background:#e0f2fe;color:#0369a1}
.ev-kind.ev-doc{background:#ede9fe;color:#6d28d9}
.ev-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#334155}
.copy-evidence{flex:0 0 auto;font:inherit;font-size:11px;padding:1px 7px;border:1px solid var(--line);border-radius:5px;background:#fff;cursor:pointer;color:#475569}
.copy-evidence:hover{border-color:var(--accent);color:var(--accent)}
/* \u2014\u2014 \u56FE\u4E0A\u589E\u5220\u5143\u7D20\uFF08script-edit-elements.ts\uFF09\uFF1A\u5F85\u65B0\u589E\u865A\u7EBF\u5360\u4F4D / \u5F85\u5220\u9664\u964D\u9971\u548C / \u521B\u5EFA\u8868\u5355 \u2014\u2014 */
.pending-add{pointer-events:none}
.pending-add rect{fill:#f8fafc;stroke:#2563eb;stroke-dasharray:5 4}
.pending-add text{fill:#2563eb;font-size:12px}
.node.pending-remove,.edge.pending-remove{opacity:.42;filter:grayscale(1)}
.node.pending-remove text{opacity:.55;text-decoration:line-through}
#elem-pending{color:#b45309}
.pending-add-rel{pointer-events:none}
.edge.pending-remove-rel{opacity:.42;filter:grayscale(1)}
body.connecting,body.connecting .node{cursor:crosshair}
#rel-pending{color:#b45309}
.connect-top-btn{font:inherit;font-size:12px;padding:2px 7px;border-radius:6px;border:1px solid var(--line);background:#fff;color:#334155;cursor:pointer}
.connect-top-btn:hover{border-color:var(--accent);color:var(--accent)}
.cvn-create-win{width:340px}
.ce-form{margin-top:0;border-top:0;padding-top:0}
.cvn-create-actions{display:flex;gap:8px;margin-top:12px}
.cvn-create-actions button{flex:1;width:auto;margin-top:0;font:inherit;font-size:13px;padding:7px;border-radius:6px;cursor:pointer;border:1px solid var(--accent);background:var(--accent);color:#fff}
.cvn-create-actions #ce-cancel{background:#fff;color:#334155;border-color:var(--line)}
`;

// packages/render/src/viewer/script-edit-elements.ts
var SCRIPT_EDIT_ELEMENTS = `
  // ===== \u56FE\u4E0A\u589E\u5220\u5143\u7D20\uFF08script-edit-elements.ts \u6CE8\u5165\uFF09=====
  // \u6682\u5B58\u6309 docId \u5206\u6876\uFF1A{ [docId]: { adds: [{id,kind,name,summary,tech?,props?}], removes: [id] } }
  var elemEditOps = {};
  function elemEditStateFor(doc){
    if (!doc) return { adds: [], removes: [] };
    if (!elemEditOps[doc.docId]) elemEditOps[doc.docId] = { adds: [], removes: [] };
    return elemEditOps[doc.docId];
  }
  function currentElemEditState(){ return elemEditStateFor(currentDoc()); }

  // \u2014\u2014 \u9876\u680F\u5F85\u529E\u8BA1\u6570\uFF08\u52A8\u6001\u63D2\u5165\uFF0C\u907F\u514D\u5360\u7528 html.ts \u7684\u51BB\u7ED3\u884C\u6570\uFF09\u2014\u2014
  function ensureElemPendingEl(){
    var el = document.getElementById("elem-pending");
    if (el) return el;
    el = document.createElement("span");
    el.id = "elem-pending";
    el.className = "sub";
    el.hidden = true;
    var anchor = document.getElementById("edit-pending");
    var parent = anchor && anchor.parentNode ? anchor.parentNode : document.querySelector("header");
    if (parent) parent.insertBefore(el, anchor && anchor.parentNode ? anchor.nextSibling : null);
    return el;
  }
  function updateElemPending(){
    var el = ensureElemPendingEl();
    if (!el) return;
    var st = currentElemEditState();
    var n = st.adds.length + st.removes.length;
    el.textContent = "\u56FE\u4E0A\u6682\u5B58 " + n;
    el.hidden = n === 0;
  }

  // \u2014\u2014 \u6682\u5B58\u89C6\u89C9\uFF1A\u5F85\u65B0\u589E = \u865A\u7EBF\u5360\u4F4D\uFF1B\u5F85\u5220\u9664 = \u964D\u9971\u548C \u2014\u2014
  function refreshPendingAddVisuals(){
    var svg = currentSvg();
    if (!svg) return;
    var old = svg.querySelectorAll(".pending-add");
    for (var r = 0; r < old.length; r++) if (old[r].parentNode) old[r].parentNode.removeChild(old[r]);
    var st = currentElemEditState();
    for (var i = 0; i < st.adds.length; i++){
      var a = st.adds[i];
      var x = 24 + (i % 3) * 176, y = 24 + Math.floor(i / 3) * 56;
      var g = document.createElementNS(SVGNS, "g");
      g.setAttribute("class", "pending-add");
      g.setAttribute("data-id", a.id);
      g.setAttribute("pointer-events", "none");
      var rect = document.createElementNS(SVGNS, "rect");
      rect.setAttribute("x", String(x)); rect.setAttribute("y", String(y));
      rect.setAttribute("width", "150"); rect.setAttribute("height", "40");
      rect.setAttribute("rx", "8"); rect.setAttribute("fill", "#f8fafc");
      rect.setAttribute("stroke", "#2563eb"); rect.setAttribute("stroke-dasharray", "5 4");
      var text = document.createElementNS(SVGNS, "text");
      text.setAttribute("x", String(x + 10)); text.setAttribute("y", String(y + 24));
      text.setAttribute("fill", "#2563eb"); text.setAttribute("font-size", "12");
      var label = String(a.name || a.id);
      if (label.length > 12) label = label.slice(0, 12) + "\u2026";
      text.textContent = "\uFF0B " + label;
      g.appendChild(rect); g.appendChild(text); svg.appendChild(g);
    }
  }
  function refreshPendingRemoveVisuals(){
    var svg = currentSvg();
    if (!svg) return;
    var marked = svg.querySelectorAll(".pending-remove");
    for (var i = 0; i < marked.length; i++) marked[i].classList.remove("pending-remove");
    var st = currentElemEditState();
    for (var j = 0; j < st.removes.length; j++){
      var el = svg.querySelector('[data-id="' + st.removes[j] + '"]');
      if (el) el.classList.add("pending-remove");
    }
  }
  function refreshElemPendingUi(){ updateElemPending(); refreshPendingAddVisuals(); refreshPendingRemoveVisuals(); }

  // \u2014\u2014 patch \u901A\u9053\uFF1AbuildPatchFor \u901A\u8FC7 pushPendingElementOps \u8FFD\u52A0\uFF0C\u5176\u5B83\u5BFC\u51FA/\u5199\u56DE\u81EA\u52A8\u5E26\u4E0A \u2014\u2014
  function pendingElementOps(doc){
    var st = elemEditStateFor(doc);
    var out = [];
    for (var i = 0; i < st.adds.length; i++){
      var a = st.adds[i];
      var value = { id: a.id, kind: a.kind, name: a.name, summary: a.summary };
      if (a.tech) value.tech = a.tech;
      if (a.props) value.props = a.props;
      out.push({ op: "add", path: "/elements/-", value: value });
    }
    for (var j = 0; j < st.removes.length; j++) out.push({ op: "remove", path: "/elements/" + st.removes[j], value: null });
    return out;
  }
  function pushPendingElementOps(doc, ops){
    var list = pendingElementOps(doc);
    for (var i = 0; i < list.length; i++) ops.push(list[i]);
    return list.length;
  }
  function isPendingElementRemove(doc, id){ return elemEditStateFor(doc).removes.indexOf(id) >= 0; }

  // \u2014\u2014 \u65B0\u5EFA\u5143\u7D20\u8868\u5355\uFF08\u590D\u7528 .cvn-win \u5916\u58F3\uFF09\u2014\u2014
  function elementKindOptions(){
    var doc = currentDoc();
    var els = (doc && doc.elements) || [];
    var seen = {}, out = [];
    for (var i = 0; i < els.length; i++){
      var k = String(els[i].kind || "");
      if (!k || seen[k]) continue;
      seen[k] = 1; out.push(k);
    }
    out.sort();
    return out.length ? out : ["container"];
  }
  function templateForKind(doc, kind){
    var els = (doc && doc.elements) || [];
    for (var i = 0; i < els.length; i++) if (els[i].kind === kind) return els[i];
    return null;
  }
  function closeCreateForm(){
    var el = document.getElementById("create-win");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function openCreateForm(at){
    closeCreateForm();
    var main = document.querySelector("main");
    if (!main) return;
    var doc = currentDoc();
    var kinds = elementKindOptions();
    var techDefault = "";
    var tpl0 = templateForKind(doc, kinds[0]);
    if (tpl0 && tpl0.tech) techDefault = String(tpl0.tech);
    var opts = "";
    for (var i = 0; i < kinds.length; i++) opts += '<option>' + esc(kinds[i]) + '</option>';
    var el = document.createElement("div");
    el.className = "cvn-win cvn-create-win";
    el.id = "create-win";
    el.innerHTML =
      '<div class="insp-head" id="ce-head"><span class="grip" aria-hidden="true" title="\u65B0\u5EFA\u5143\u7D20"></span><span class="hint">\u65B0\u5EFA\u5143\u7D20\uFF08\u53EA\u8FDB\u6682\u5B58\uFF09</span>' +
      '<span class="insp-actions"><button class="insp-close" id="ce-close" title="\u5173\u95ED">\xD7</button></span></div>' +
      '<div class="insp-body form ce-form">' +
      '<label>\u540D\u79F0\uFF08\u5FC5\u586B\uFF09</label><input id="ce-name" data-field="ce-name" placeholder="\u4F8B\u5982\uFF1A\u8BA2\u5355\u670D\u52A1">' +
      '<label>\u7C7B\u578B kind</label><select id="ce-kind" data-field="ce-kind">' + opts + '</select>' +
      '<label>\u804C\u8D23 summary</label><textarea id="ce-summary" data-field="ce-summary" placeholder="\u7559\u7A7A\u5219\u4E0E\u540D\u79F0\u76F8\u540C"></textarea>' +
      '<label>\u6280\u672F tech</label><input id="ce-tech" data-field="ce-tech" value="' + esc(techDefault) + '">' +
      '<div class="cvn-create-actions"><button id="ce-create">\u521B\u5EFA</button><button type="button" id="ce-cancel">\u53D6\u6D88</button></div>' +
      '<p class="hint">\u521B\u5EFA\u53EA\u8FDB\u6682\u5B58\uFF1A\u5BFC\u51FA/\u5199\u56DE\u8865\u4E01\u5E76\u901A\u8FC7\u95E8\u7981\u540E\u624D\u771F\u6B63\u843D\u76D8\u3002</p>' +
      '</div>';
    main.appendChild(el);
    el.hidden = false;
    el.style.zIndex = "40";
    var rect = main.getBoundingClientRect ? main.getBoundingClientRect() : { left: 0, top: 0 };
    var cx = at && isFinite(at.clientX) ? at.clientX : rect.left + 80;
    var cy = at && isFinite(at.clientY) ? at.clientY : rect.top + 80;
    var maxL = (main.clientWidth || 900) - 350, maxT = (main.clientHeight || 600) - 300;
    el.style.left = Math.max(8, Math.min(cx - rect.left + 12, Math.max(8, maxL))) + "px";
    el.style.top = Math.max(8, Math.min(cy - rect.top + 10, Math.max(8, maxT))) + "px";
    document.getElementById("ce-close").addEventListener("click", function(ev){ ev.stopPropagation(); closeCreateForm(); });
    document.getElementById("ce-cancel").addEventListener("click", function(ev){ ev.stopPropagation(); closeCreateForm(); });
    document.getElementById("ce-create").addEventListener("click", function(ev){ ev.stopPropagation(); submitCreateElement(); });
    var kindEl = document.getElementById("ce-kind");
    if (kindEl) kindEl.addEventListener("change", function(){
      var tpl = templateForKind(currentDoc(), String(this.value));
      var techEl = document.getElementById("ce-tech");
      if (techEl && tpl && tpl.tech) techEl.value = String(tpl.tech);
    });
    var nameEl = document.getElementById("ce-name");
    if (nameEl && nameEl.focus) nameEl.focus();
  }

  /** newId() \u4EA7\u51FA a.<\u5927\u5199 Crockford>\uFF1B\u5143\u7D20 id \u9700\u5339\u914D schema ^e\\.[a-z][a-z0-9-]{0,62}$ */
  function newElementId(){
    var raw = String(newId()).slice(2).toLowerCase().replace(/[^a-z0-9-]/g, "z");
    if (!/^[a-z]/.test(raw)) raw = "e" + raw;
    return "e." + raw;
  }
  function elementNameTaken(doc, name){
    var els = (doc && doc.elements) || [];
    for (var i = 0; i < els.length; i++) if (els[i].name === name) return true;
    var st = elemEditStateFor(doc);
    for (var j = 0; j < st.adds.length; j++) if (st.adds[j].name === name) return true;
    return false;
  }
  function submitCreateElement(){
    var doc = currentDoc();
    if (!doc) return;
    var nameEl = document.getElementById("ce-name");
    var name = nameEl ? String(nameEl.value).trim() : "";
    if (!name) { alert("\u540D\u79F0\u5FC5\u586B"); return; }
    if (elementNameTaken(doc, name)) { alert("\u5DF2\u5B58\u5728\u540C\u540D\u5143\u7D20\uFF1A" + name); return; }
    var kindEl = document.getElementById("ce-kind");
    var kind = kindEl ? String(kindEl.value) : "container";
    if (!kind) kind = "container";
    var sumEl = document.getElementById("ce-summary");
    var summary = sumEl ? String(sumEl.value).trim() : "";
    if (!summary) summary = name;
    var techEl = document.getElementById("ce-tech");
    var tech = techEl ? String(techEl.value).trim() : "";
    var rec = { id: newElementId(), kind: kind, name: name, summary: summary };
    if (tech) rec.tech = tech;
    var tpl = templateForKind(doc, kind);
    if (tpl && tpl.props && Object.keys(tpl.props).length) rec.props = JSON.parse(JSON.stringify(tpl.props));
    var st = elemEditStateFor(doc);
    st.adds.push(rec);
    closeCreateForm();
    refreshElemPendingUi();
    showUndoToast("\u5DF2\u6682\u5B58\u65B0\u589E\u5143\u7D20\u300C" + name + "\u300D", "\u64A4\u9500");
    pushUndo(function(){
      var s2 = elemEditStateFor(doc);
      s2.adds = s2.adds.filter(function(x){ return x.id !== rec.id; });
      refreshElemPendingUi();
    });
  }

  // \u2014\u2014 \u6682\u5B58\u5220\u9664\uFF08\u53EA\u5BF9 kind=element\uFF1B\u88AB\u5F15\u7528\u65F6\u62E6\u4F4F\uFF09\u2014\u2014
  function deleteBlockReason(doc, id){
    var anns = visibleAnns(doc);
    var n = 0;
    for (var i = 0; i < anns.length; i++){
      var t = anns[i].target || {};
      if (t.kind === "element" && t.id === id) n++;
    }
    if (n) return "\u8BE5\u5143\u7D20\u88AB " + n + " \u6761\u6279\u6CE8\u5F15\u7528\uFF0C\u5148\u5904\u7406\u6279\u6CE8\u518D\u5220\u9664";
    var rels = (doc && doc.relations) || [];
    var m = 0, first = "";
    var relRemoved = relEditStateFor(doc).removes;
    for (var j = 0; j < rels.length; j++){
      if (relRemoved.indexOf(String(rels[j].id)) >= 0) continue;
      var from = String(rels[j].from || "").split(":")[0];
      var to = String(rels[j].to || "").split(":")[0];
      if (from === id || to === id) { m++; if (!first) first = String(rels[j].id || ""); }
    }
    if (m) return "\u8BE5\u5143\u7D20\u88AB " + m + " \u6761\u5173\u7CFB\u5F15\u7528\uFF08\u5982 " + first + "\uFF09\uFF0C\u5148\u5220\u9664\u5173\u7CFB\u518D\u5220\u9664\u5143\u7D20";
    var frames = (doc && doc.frames) || [];
    for (var k = 0; k < frames.length; k++){
      var members = frames[k].members || [];
      if (members.indexOf(id) >= 0) return "\u8BE5\u5143\u7D20\u662F\u6846 " + String(frames[k].id || "") + " \u7684\u6210\u5458\uFF0C\u5148\u79FB\u51FA\u6846\u518D\u5220\u9664";
    }
    return "";
  }
  function stageToggleRemove(id){
    var doc = currentDoc();
    if (!doc) return;
    var st = elemEditStateFor(doc);
    var idx = st.removes.indexOf(id);
    if (idx >= 0){
      st.removes.splice(idx, 1);
      refreshElemPendingUi();
      showToast("\u5DF2\u6062\u590D\u5143\u7D20\uFF08\u64A4\u9500\u6682\u5B58\u5220\u9664\uFF09");
      return;
    }
    var addIdx = -1;
    for (var i = 0; i < st.adds.length; i++) if (st.adds[i].id === id) addIdx = i;
    if (addIdx >= 0){
      st.adds.splice(addIdx, 1);
      refreshElemPendingUi();
      showToast("\u5DF2\u64A4\u9500\u65B0\u589E\u5143\u7D20");
      return;
    }
    var why = deleteBlockReason(doc, id);
    if (why) { showToast(why); return; }
    st.removes.push(id);
    refreshElemPendingUi();
    showUndoToast("\u5DF2\u6682\u5B58\u5220\u9664\u5143\u7D20 " + id + "\uFF08\u5BFC\u51FA\u65F6\u751F\u6210 remove\uFF09", "\u64A4\u9500");
    pushUndo(function(){
      var s2 = elemEditStateFor(doc);
      s2.removes = s2.removes.filter(function(x){ return x !== id; });
      refreshElemPendingUi();
    });
  }

  // \u2014\u2014 \u4E8B\u4EF6\u5165\u53E3\uFF08html.ts \u53EA\u505A\u4E00\u884C\u63A5\u7EBF\uFF1Adblclick / keydown\uFF09\u2014\u2014
  function onCanvasDblclick(ev){
    var t = ev.target;
    if (t && t.closest && t.closest(".node, .edge, .cvn-win")) { zoomAt(ev.clientX, ev.clientY, 1.35); return; }
    openCreateForm(ev);
  }
  function onElementKeydown(ev){
    var t = ev.target;
    var tag = t && t.tagName ? String(t.tagName).toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    if (ev.key !== "Delete" && ev.key !== "Backspace") return;
    if (!selected || selected.kind !== "element") return;
    ev.preventDefault();
    stageToggleRemove(selected.id);
  }

  ensureElemPendingEl();
`;

// packages/render/src/viewer/script-edit-relations.ts
var SCRIPT_EDIT_RELATIONS = `
  // ===== \u56FE\u4E0A\u589E\u5220\u5173\u7CFB\uFF08script-edit-relations.ts \u6CE8\u5165\uFF09=====
  var relEditOps = {};
  function relEditStateFor(doc){
    if (!doc) return { adds: [], removes: [] };
    if (!relEditOps[doc.docId]) relEditOps[doc.docId] = { adds: [], removes: [] };
    return relEditOps[doc.docId];
  }
  function currentRelEditState(){ return relEditStateFor(currentDoc()); }

  // \u2014\u2014 \u9876\u680F\u5F85\u529E\u8BA1\u6570\uFF08\u52A8\u6001\u63D2\u5165\u5230 #elem-pending \u65C1\uFF0C\u4E0D\u5360 html.ts \u51BB\u7ED3\u884C\u6570\uFF09\u2014\u2014
  function ensureRelPendingEl(){
    var el = document.getElementById("rel-pending");
    if (el) return el;
    el = document.createElement("span");
    el.id = "rel-pending";
    el.className = "sub";
    el.hidden = true;
    var anchor = document.getElementById("elem-pending");
    var parent = anchor && anchor.parentNode ? anchor.parentNode : document.querySelector("header");
    if (parent) parent.insertBefore(el, anchor ? anchor.nextSibling : null);
    return el;
  }
  function updateRelPending(){
    var el = ensureRelPendingEl();
    if (!el) return;
    var st = currentRelEditState();
    var n = st.adds.length + st.removes.length;
    el.textContent = "\u5173\u7CFB\u6682\u5B58 " + n;
    el.hidden = n === 0;
  }

  // \u2014\u2014 \u89C6\u89C9\uFF1A\u6682\u5B58\u65B0\u5173\u7CFB = \u865A\u7EBF\u76F4\u7EBF overlay\uFF1B\u5F85\u5220\u5173\u7CFB = \u8FB9\u964D\u9971\u548C \u2014\u2014
  function refreshPendingRelVisuals(){
    var svg = currentSvg();
    if (!svg) return;
    var old = svg.querySelectorAll(".pending-add-rel");
    for (var r = 0; r < old.length; r++) if (old[r].parentNode) old[r].parentNode.removeChild(old[r]);
    var marked = svg.querySelectorAll(".pending-remove-rel");
    for (var m = 0; m < marked.length; m++) marked[m].classList.remove("pending-remove-rel");
    var st = currentRelEditState();
    var doc = currentDoc();
    for (var i = 0; i < st.adds.length; i++){
      var a = st.adds[i];
      var p1 = doc && doc.positions ? doc.positions[a.from] : null;
      var p2 = doc && doc.positions ? doc.positions[a.to] : null;
      if (!p1 || !p2) continue;
      var ln = document.createElementNS(SVGNS, "line");
      ln.setAttribute("class", "pending-add-rel");
      ln.setAttribute("data-id", a.id);
      ln.setAttribute("x1", String(p1[0])); ln.setAttribute("y1", String(p1[1]));
      ln.setAttribute("x2", String(p2[0])); ln.setAttribute("y2", String(p2[1]));
      ln.setAttribute("stroke", "#2563eb");
      ln.setAttribute("stroke-width", "2");
      ln.setAttribute("stroke-dasharray", "6 4");
      ln.setAttribute("pointer-events", "none");
      var tip = document.createElementNS(SVGNS, "title");
      tip.textContent = "\u5F85\u65B0\u589E\u5173\u7CFB " + a.kind + "\uFF1A" + a.summary;
      ln.appendChild(tip);
      svg.appendChild(ln);
    }
    for (var j = 0; j < st.removes.length; j++){
      var edge = svg.querySelector('.edge[data-id="' + st.removes[j] + '"]');
      if (edge) edge.classList.add("pending-remove-rel");
    }
  }
  function refreshRelPendingUi(){ updateRelPending(); refreshPendingRelVisuals(); }

  // \u2014\u2014 patch \u901A\u9053\uFF1AbuildPatchFor \u7ECF pushPendingRelationOps \u8FFD\u52A0 \u2014\u2014
  function pendingRelationOps(doc){
    var st = relEditStateFor(doc);
    var out = [];
    for (var i = 0; i < st.adds.length; i++){
      var a = st.adds[i];
      out.push({ op: "add", path: "/relations/-", value: { id: a.id, kind: a.kind, from: a.from, to: a.to, summary: a.summary } });
    }
    for (var j = 0; j < st.removes.length; j++) out.push({ op: "remove", path: "/relations/" + st.removes[j], value: null });
    return out;
  }
  function pushPendingRelationOps(doc, ops){
    var list = pendingRelationOps(doc);
    for (var i = 0; i < list.length; i++) ops.push(list[i]);
    return list.length;
  }

  /** newId() \u4EA7\u51FA a.<\u5927\u5199 Crockford>\uFF1B\u5173\u7CFB id \u9700\u5339\u914D schema ^r\\.[a-z][a-z0-9-]{0,62}$ */
  function newRelationId(){
    var raw = String(newId()).slice(2).toLowerCase().replace(/[^a-z0-9-]/g, "z");
    if (!/^[a-z]/.test(raw)) raw = "r" + raw;
    return "r." + raw;
  }

  // \u2014\u2014 \u8FDE\u7EBF\u6A21\u5F0F \u2014\u2014
  var connectingFrom = null;
  function startConnecting(fromId){
    var doc = currentDoc();
    if (!doc) return;
    var why = elementUsableForConnect(doc, fromId);
    if (why) { showToast(why); return; }
    connectingFrom = fromId;
    document.body.classList.add("connecting");
    showToast("\u8FDE\u7EBF\u6A21\u5F0F\uFF1A\u70B9\u51FB\u76EE\u6807\u5143\u7D20\uFF08Esc \u6216\u70B9\u7A7A\u767D\u53D6\u6D88\uFF09");
  }
  function cancelConnecting(){
    if (!connectingFrom) return;
    connectingFrom = null;
    document.body.classList.remove("connecting");
  }
  /** \u5143\u7D20\u662F\u5426\u53EF\u7528\u4E8E\u8FDE\u7EBF\uFF1A\u5DF2\u5B58\u5728\u3001\u672A\u6682\u5B58\u5220\u9664\u3001\u672A\u6682\u5B58\u65B0\u589E */
  function elementUsableForConnect(doc, id){
    if (isPendingElementRemove(doc, id)) return "\u8BE5\u5143\u7D20\u5DF2\u6682\u5B58\u5220\u9664\uFF0C\u5148\u64A4\u9500\u5220\u9664\u518D\u8FDE\u7EBF";
    var st = elemEditStateFor(doc);
    for (var i = 0; i < st.adds.length; i++) if (st.adds[i].id === id) return "\u8BE5\u5143\u7D20\u5C1A\u672A\u5199\u56DE\uFF08\u6682\u5B58\u65B0\u589E\uFF09\uFF0C\u5148\u5199\u56DE\u518D\u8FDE\u7EBF";
    if (!byId((doc && doc.elements) || [], id)) return "\u5143\u7D20\u4E0D\u5B58\u5728\uFF1A" + id;
    return "";
  }
  function completeConnecting(ev){
    var doc = currentDoc();
    var fromId = connectingFrom;
    var t = ev.target && ev.target.closest ? ev.target.closest(".node") : null;
    var toId = t ? t.getAttribute("data-id") : "";
    if (!fromId){ return; }
    if (!toId){ cancelConnecting(); showToast("\u5DF2\u53D6\u6D88\u8FDE\u7EBF"); return; }
    if (toId === fromId){ showToast("\u8D77\u70B9\u4E0E\u7EC8\u70B9\u4E0D\u80FD\u662F\u540C\u4E00\u4E2A\u5143\u7D20"); return; }
    var why1 = elementUsableForConnect(doc, fromId);
    if (why1){ showToast(why1); cancelConnecting(); return; }
    var why2 = elementUsableForConnect(doc, toId);
    if (why2){ showToast(why2); cancelConnecting(); return; }
    connectingFrom = null;
    document.body.classList.remove("connecting");
    openRelationForm({ from: fromId, to: toId }, ev);
  }

  // \u2014\u2014 \u5173\u7CFB\u8868\u5355\uFF08\u590D\u7528 .cvn-win \u5916\u58F3\uFF09\u2014\u2014
  function relationKindOptions(doc){
    var rels = (doc && doc.relations) || [];
    var seen = {}, out = [];
    for (var i = 0; i < rels.length; i++){
      var k = String(rels[i].kind || "");
      if (!k || seen[k]) continue;
      seen[k] = 1; out.push(k);
    }
    out.sort();
    return out.length ? out : ["calls"];
  }
  function closeRelationForm(){
    var el = document.getElementById("relform-win");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function openRelationForm(pair, at){
    closeRelationForm();
    var main = document.querySelector("main");
    if (!main) return;
    var doc = currentDoc();
    var kinds = relationKindOptions(doc);
    var opts = "";
    for (var i = 0; i < kinds.length; i++) opts += '<option>' + esc(kinds[i]) + '</option>';
    var el = document.createElement("div");
    el.className = "cvn-win cvn-create-win";
    el.id = "relform-win";
    el.innerHTML =
      '<div class="insp-head"><span class="grip" aria-hidden="true" title="\u65B0\u5EFA\u5173\u7CFB"></span><span class="hint">\u65B0\u5EFA\u5173\u7CFB\uFF08\u53EA\u8FDB\u6682\u5B58\uFF09</span>' +
      '<span class="insp-actions"><button class="insp-close" id="rf-close" title="\u5173\u95ED">\xD7</button></span></div>' +
      '<div class="insp-body form ce-form">' +
      '<p class="hint">' + esc(pair.from) + ' \u21D2 ' + esc(pair.to) + '</p>' +
      '<label>\u7C7B\u578B kind</label><select id="rf-kind">' + opts + '</select>' +
      '<label>\u804C\u8D23 summary\uFF08\u5FC5\u586B\uFF09</label><textarea id="rf-summary" placeholder="\u8FD9\u6761\u5173\u7CFB\u8868\u8FBE\u4EC0\u4E48\u6570\u636E/\u8C03\u7528\uFF1F"></textarea>' +
      '<div class="cvn-create-actions"><button id="rf-create">\u521B\u5EFA</button><button type="button" id="rf-cancel">\u53D6\u6D88</button></div>' +
      '<p class="hint">\u521B\u5EFA\u53EA\u8FDB\u6682\u5B58\uFF1A\u5BFC\u51FA/\u5199\u56DE\u8865\u4E01\u5E76\u901A\u8FC7\u95E8\u7981\u540E\u624D\u771F\u6B63\u843D\u76D8\u3002</p>' +
      '</div>';
    main.appendChild(el);
    el.hidden = false;
    el.style.zIndex = "40";
    var rect = main.getBoundingClientRect ? main.getBoundingClientRect() : { left: 0, top: 0 };
    var cx = at && isFinite(at.clientX) ? at.clientX : rect.left + 80;
    var cy = at && isFinite(at.clientY) ? at.clientY : rect.top + 80;
    var maxL = (main.clientWidth || 900) - 350, maxT = (main.clientHeight || 600) - 300;
    el.style.left = Math.max(8, Math.min(cx - rect.left + 12, Math.max(8, maxL))) + "px";
    el.style.top = Math.max(8, Math.min(cy - rect.top + 10, Math.max(8, maxT))) + "px";
    document.getElementById("rf-close").addEventListener("click", function(ev){ ev.stopPropagation(); closeRelationForm(); });
    document.getElementById("rf-cancel").addEventListener("click", function(ev){ ev.stopPropagation(); closeRelationForm(); });
    document.getElementById("rf-create").addEventListener("click", function(ev){ ev.stopPropagation(); submitCreateRelation(pair); });
    var sumEl = document.getElementById("rf-summary");
    if (sumEl && sumEl.focus) sumEl.focus();
  }
  function submitCreateRelation(pair){
    var doc = currentDoc();
    if (!doc) return;
    var sumEl = document.getElementById("rf-summary");
    var summary = sumEl ? String(sumEl.value).trim() : "";
    if (!summary) { alert("summary \u5FC5\u586B\uFF1A\u5199\u6E05\u8FD9\u6761\u5173\u7CFB\u8868\u8FBE\u4EC0\u4E48"); return; }
    var kindEl = document.getElementById("rf-kind");
    var kind = kindEl ? String(kindEl.value) : "calls";
    if (!kind) kind = "calls";
    var rec = { id: newRelationId(), kind: kind, from: pair.from, to: pair.to, summary: summary };
    var st = relEditStateFor(doc);
    st.adds.push(rec);
    closeRelationForm();
    refreshRelPendingUi();
    showUndoToast("\u5DF2\u6682\u5B58\u65B0\u589E\u5173\u7CFB " + pair.from + " \u21D2 " + pair.to, "\u64A4\u9500");
    pushUndo(function(){
      var s2 = relEditStateFor(doc);
      s2.adds = s2.adds.filter(function(x){ return x.id !== rec.id; });
      refreshRelPendingUi();
    });
  }

  // \u2014\u2014 \u6682\u5B58\u5220\u9664\u5173\u7CFB\uFF08Delete \u952E\uFF1B\u88AB\u6279\u6CE8\u5F15\u7528\u62E6\u622A\uFF09\u2014\u2014
  function relationDeleteBlockReason(doc, id){
    var anns = visibleAnns(doc);
    var n = 0;
    for (var i = 0; i < anns.length; i++){
      var t = anns[i].target || {};
      if (t.kind === "relation" && t.id === id) n++;
    }
    if (n) return "\u8BE5\u5173\u7CFB\u88AB " + n + " \u6761\u6279\u6CE8\u5F15\u7528\uFF08\u542B\u6BB5\u7EA7\u6279\u6CE8\uFF09\uFF0C\u5148\u5904\u7406\u6279\u6CE8\u518D\u5220\u9664";
    return "";
  }
  function stageToggleRelRemove(id){
    var doc = currentDoc();
    if (!doc) return;
    var st = relEditStateFor(doc);
    var idx = st.removes.indexOf(id);
    if (idx >= 0){
      st.removes.splice(idx, 1);
      refreshRelPendingUi();
      showToast("\u5DF2\u6062\u590D\u5173\u7CFB\uFF08\u64A4\u9500\u6682\u5B58\u5220\u9664\uFF09");
      return;
    }
    var addIdx = -1;
    for (var i = 0; i < st.adds.length; i++) if (st.adds[i].id === id) addIdx = i;
    if (addIdx >= 0){
      st.adds.splice(addIdx, 1);
      refreshRelPendingUi();
      showToast("\u5DF2\u64A4\u9500\u65B0\u589E\u5173\u7CFB");
      return;
    }
    var why = relationDeleteBlockReason(doc, id);
    if (why) { showToast(why); return; }
    st.removes.push(id);
    refreshRelPendingUi();
    showUndoToast("\u5DF2\u6682\u5B58\u5220\u9664\u5173\u7CFB " + id + "\uFF08\u5BFC\u51FA\u65F6\u751F\u6210 remove\uFF09", "\u64A4\u9500");
    pushUndo(function(){
      var s2 = relEditStateFor(doc);
      s2.removes = s2.removes.filter(function(x){ return x !== id; });
      refreshRelPendingUi();
    });
  }

  // \u2014\u2014 \u4E8B\u4EF6\u5165\u53E3\uFF08html.ts \u53EA\u505A\u4E00\u884C\u63A5\u7EBF\uFF1Akeydown \u8FFD\u52A0\u8C03\u7528\uFF09\u2014\u2014
  function onRelationKeydown(ev){
    var t = ev.target;
    var tag = t && t.tagName ? String(t.tagName).toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    if (ev.key !== "Delete" && ev.key !== "Backspace") return;
    if (!selected || selected.kind !== "relation") return;
    ev.preventDefault();
    stageToggleRelRemove(selected.id);
  }

  ensureRelPendingEl();
`;

// packages/render/src/viewer/script-state.ts
var SCRIPT_STATE = `  var draggingWin = false;
  // \u62D6\u62FD\u7A97\u53E3\u671F\u95F4\u7684"\u6307\u9488\u5C01\u5370"\uFF1A
  //   draggingWin \u53EA\u5728\u6309\u4F4F\u65F6\u6709\u6548\uFF0C\u4F46 pointerenter/click \u5F80\u5F80\u5728 pointerup **\u4E4B\u540E**\u624D\u843D\u5230\u753B\u5E03\u4E0A
  //   \uFF08\u7A97\u53E3\u79FB\u5F00 \u2192 \u6307\u9488\u4E0B\u65B9\u6362\u6210\u522B\u7684\u5143\u7D20 \u2192 \u4E8B\u4EF6\u5728\u91CA\u653E\u77AC\u95F4\u6D3E\u53D1\uFF09\uFF0C\u4E8E\u662F"\u62D6\u5B8C\u7ACB\u523B\u89E6\u53D1\u522B\u7684\u5143\u7D20"\u3002
  //   \u56E0\u6B64\u91CA\u653E\u540E\u518D\u5C01\u5370\u4E00\u5C0F\u6BB5\u65F6\u95F4\uFF0C\u8986\u76D6\u91CA\u653E\u77AC\u95F4\u7684\u6B8B\u4F59\u4E8B\u4EF6\u3002
  // panning \u540C\u7406\uFF1A\u753B\u5E03\u5E73\u79FB\u65F6\u6307\u9488\u4E0D\u52A8\u800C\u753B\u5E03\u5728\u52A8\uFF0C\u8282\u70B9/\u8FDE\u7EBF\u7167\u6837\u6D3E\u53D1 pointerenter\uFF0C
  // \u82E5\u53EA\u5C01 draggingWin\uFF0C"\u62D6\u753B\u5E03\u626B\u8FC7\u5143\u7D20"\u5C31\u4F1A\u4E00\u8DEF\u5F39\u60AC\u6D6E\u7A97\uFF08\u5B9E\u6D4B bug\uFF0C\u89C1 viewer.verify.test.ts\uFF09\u3002
  var SUPPRESS_AFTER_DRAG_MS = 260;
  var pointerSuppressedUntil = 0;
  var panning = false;
  function pointerSuppressed(){
    return draggingWin || panning || (pointerSuppressedUntil && Date.now() < pointerSuppressedUntil);
  }
  // hover \u8272\u5FC6\uFF1A\u540C\u4E00 (kind,id,segment) \u7684 hover \u7A97\u5728 400ms \u5185\u91CD\u5F00\u65F6\u590D\u7528\u540C\u4E00\u989C\u8272\uFF0C
  // \u907F\u514D"\u7A97\u53E3\u76D6\u4F4F\u5143\u7D20 \u2192 leave \u2192 close \u2192 enter \u2192 \u91CD\u65B0\u5206\u914D\u989C\u8272"\u7684\u632F\u8361\u95EA\u8272\u3002
  var hoverColorMemo = {};

  function normalize(v){
    if (Array.isArray(v)) return { add: v, status: {}, deleted: [], edited: {}, checked: {} };
    if (v && typeof v === "object") return { add: v.add || [], status: v.status || {}, deleted: v.deleted || [], edited: v.edited || {}, checked: v.checked || {} };
    return { add: [], status: {}, deleted: [], edited: {}, checked: {} };
  }
  function load(){
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || "{}") || {};
      var out = {};
      for (var k in raw) if (Object.prototype.hasOwnProperty.call(raw, k)) out[k] = normalize(raw[k]);
      return out;
    } catch (e) { return {}; }
  }
  function save(){
    try { localStorage.setItem(STORE, JSON.stringify(local)); } catch (e) {}
  }
  function byId(list, id){ for (var i=0;i<list.length;i++) if (list[i].id===id) return list[i]; return null; }
  function docByKey(key){ for (var i=0;i<DATA.docs.length;i++) if (DATA.docs[i].key===key) return DATA.docs[i]; return null; }
  /** \u6309 docId / key / id \u4EFB\u4E00\u547D\u4E2D\uFF08\u5199\u56DE\u4E0E\u5BFC\u51FA\u90FD\u6309 docId \u5B9A\u4F4D\uFF0C\u907F\u514D key\u2260docId \u65F6\u53D6\u4E0D\u5230\uFF09 */
  function docByAny(k){ for (var i=0;i<DATA.docs.length;i++){ var d=DATA.docs[i]; if (d.docId===k || d.key===k || d.id===k) return d; } return null; }
  function currentDoc(){ return docByKey(current); }
  function editOpsFor(doc){
    if (!doc) return {};
    if (!editOps[doc.docId]) editOps[doc.docId] = {};
    return editOps[doc.docId];
  }
  function currentEditOps(){ return editOpsFor(currentDoc()); }
  function localFor(id){
    if (!local[id]) local[id] = { add: [], status: {}, deleted: [], edited: {}, checked: {} };
    return local[id];
  }
  function allAnns(doc){ return doc.annotations.concat(localFor(doc.docId).add); }
  function isAnnDeleted(doc, id){ return localFor(doc.docId).deleted.indexOf(id) >= 0; }
  function effAnn(doc, a){
    var ov = localFor(doc.docId).edited[a.id];
    if (!ov) return a;
    var out = {};
    for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (var k2 in ov) if (Object.prototype.hasOwnProperty.call(ov, k2)) out[k2] = ov[k2];
    return out;
  }
  function visibleAnns(doc){ var l = localFor(doc.docId); return doc.annotations.filter(function(a){ return l.deleted.indexOf(a.id) < 0; }).map(function(a){ return effAnn(doc, a); }).concat(l.add.map(function(a){ return effAnn(doc, a); })); }
  function effStatus(doc, a){ var ov = localFor(doc.docId).status[a.id]; return ov || a.status; }
  function refreshCheckedBadges(doc){
    // \u5728"\u5F53\u524D\u6FC0\u6D3B\u6587\u6863"\u7684 SVG \u4E0A\u753B \u2713 \u5FBD\u7AE0\uFF08\u591A\u6587\u6863\u7ED3\u6784\uFF1A\u6BCF\u6587\u6863\u4E00\u4E2A .doc section + \u4E00\u4E2A svg\uFF09
    // \u6CE8\u610F\uFF1Asection \u7684 data-doc \u5B58\u7684\u662F key\uFF08docId#viewId\uFF0C\u89C1\u4E0B\u65B9\u6E32\u67D3\u5904\uFF09\uFF0C\u4E0D\u662F docId\u3002
    //       \u7528 docId \u4F1A\u6C38\u8FDC\u5339\u914D\u4E0D\u5230 \u2192 \u5FBD\u7AE0\u753B\u4E0D\u51FA\u6765\u3002\u4F18\u5148 key\uFF0C\u56DE\u9000 docId \u517C\u5BB9\u65E7\u7ED3\u6784\u3002
    var docKeyAttr = doc.key || doc.docId;
    var section = document.querySelector('.doc[data-doc="' + docKeyAttr + '"]:not([hidden])')
      || document.querySelector('.doc[data-doc="' + doc.docId + '"]:not([hidden])');
    var svg = section ? section.querySelector("svg") : null;
    if (!svg) return;
    svg.querySelectorAll(".verified-badge").forEach(function(b){ b.remove(); });
    var checked = localFor(doc.docId).checked;
    for (var id in checked) {
      if (!Object.prototype.hasOwnProperty.call(checked, id)) continue;
      var el = svg.querySelector('[data-id="' + id + '"]');
      if (!el) continue;
      var bb = el.getBBox ? el.getBBox() : { x: 0, y: 0, width: 120, height: 40 };
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "verified-badge");
      var cx = bb.x + bb.width + 4, cy = bb.y - 4;
      g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#16a34a" stroke="#fff" stroke-width="1.5"/><path d="M' + (cx-3.5) + ' ' + cy + ' L' + (cx-1) + ' ' + (cy+2.8) + ' L' + (cx+3.5) + ' ' + (cy-2.5) + '" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      g.setAttribute("pointer-events", "none");
      svg.appendChild(g);
    }
  }
  function pendingCount(doc){ var l = localFor(doc.docId); return l.add.length + Object.keys(l.status).length + l.deleted.length + Object.keys(l.checked).length + Object.keys(l.edited).length; }

  function esc(s){
    return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  }
  function newId(){
    var A = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", out = "";
    for (var i=0;i<26;i++) out += A.charAt(Math.floor(Math.random()*A.length));
    return "a." + out;
  }
  function nowISO(){
    var d = new Date();
    function p(n){ return (n<10?"0":"") + n; }
    var off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-";
    off = Math.abs(off);
    return d.getFullYear() + "-" + p(d.getMonth()+1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) + sign + p(Math.floor(off/60)) + ":" + p(off%60);
  }`;

// packages/render/src/html.ts
var GROUP_ORDER = ["\u81EA\u8EAB\u67B6\u6784", "\u7CFB\u7EDF\u5951\u7EA6", "\u793A\u4F8B\u6F14\u793A", "\u6A21\u677F", "\u5176\u4ED6"];
function groupFromId(id) {
  if (id === "covenant/self-architecture")
    return "\u81EA\u8EAB\u67B6\u6784";
  if (id === "covenant/self")
    return "\u7CFB\u7EDF\u5951\u7EA6";
  if (id === "covenant/package-graph")
    return "\u793A\u4F8B\u6F14\u793A";
  if (/^templates?\//.test(id))
    return "\u6A21\u677F";
  if (/^(example|examples|order|orders|payments|topology|quickstart)\//.test(id))
    return "\u793A\u4F8B\u6F14\u793A";
  return "\u5176\u4ED6";
}
function docGroup(view) {
  const declared = view.doc.meta?.group;
  if (typeof declared === "string" && declared.trim())
    return declared.trim();
  const src = (view.source ?? "").replace(/\\/g, "/");
  if (src) {
    if (/(^|\/)arch\//.test(src))
      return "\u7CFB\u7EDF\u5951\u7EA6";
    if (/examples\/covenant-self[^/]*$/.test(src))
      return "\u81EA\u8EAB\u67B6\u6784";
    if (/(^|\/)examples\//.test(src))
      return "\u793A\u4F8B\u6F14\u793A";
    if (/(^|\/)templates\//.test(src))
      return "\u6A21\u677F";
  }
  return groupFromId(view.doc.id);
}
function groupRank(name) {
  const i = GROUP_ORDER.indexOf(name);
  return i < 0 ? GROUP_ORDER.length : i;
}
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
function anchors(layout2) {
  const elements = {};
  for (const [id, r] of Object.entries(layout2.nodes)) {
    elements[id] = [r.x + r.w - 12, r.y + 12];
  }
  const relations = {};
  for (const e of layout2.edges) {
    const p = e.points;
    const mid = p.length === 4 ? { x: (p[1].x + p[2].x) / 2, y: (p[1].y + p[2].y) / 2 } : p[0] ?? { x: 0, y: 0 };
    relations[e.id] = [mid.x + 18, mid.y - 8];
  }
  return { elements, relations };
}
function polylineMidpoint(points) {
  if (points.length === 0)
    return { x: 0, y: 0 };
  if (points.length === 1)
    return { ...points[0] };
  const segs = [];
  let total = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a, b, len });
    total += len;
  }
  if (total === 0)
    return { ...points[0] };
  const target = total / 2;
  let acc = 0;
  for (const s of segs) {
    if (acc + s.len >= target) {
      const t = s.len === 0 ? 0 : (target - acc) / s.len;
      return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
    }
    acc += s.len;
  }
  return { ...points[points.length - 1] };
}
function relationSegments(layout2, doc, viewDef) {
  const junction = viewDef?.present?.node_style === "junction";
  const out = {};
  for (const e of layout2.edges) {
    let points = e.points.map((p) => [p.x, p.y]);
    if (junction) {
      const rel = (doc.relations ?? []).find((r) => r.id === e.id);
      const from = rel ? layout2.nodes[rel.from] : void 0;
      const to = rel ? layout2.nodes[rel.to] : void 0;
      if (from && to) {
        points = [
          [from.x + from.w / 2, from.y + from.h / 2],
          [to.x + to.w / 2, to.y + to.h / 2]
        ];
      }
    }
    out[e.id] = { points, segmentCount: Math.max(1, points.length - 1) };
  }
  return out;
}
function centers(layout2, segments) {
  const elements = {};
  for (const [id, r] of Object.entries(layout2.nodes)) {
    elements[id] = [r.x + r.w / 2, r.y + r.h / 2];
  }
  const relations = {};
  for (const e of layout2.edges) {
    const g = segments[e.id];
    const mid = polylineMidpoint(
      g ? g.points.map((p) => ({ x: p[0], y: p[1] })) : e.points
    );
    relations[e.id] = [mid.x, mid.y];
  }
  return { elements, relations };
}
var IMPL_STATUS_ORDER = {
  implemented: 0,
  partial: 1,
  planned: 2,
  not_connected: 3,
  unknown: 4
};
function weakerImplStatus(a, b) {
  return IMPL_STATUS_ORDER[b] > IMPL_STATUS_ORDER[a] ? b : a;
}
function projectEvidence(list) {
  if (!list || list.length === 0)
    return void 0;
  return list.map((ev) => {
    const out = { kind: ev.kind, path: ev.path };
    if (ev.lines)
      out.lines = ev.lines;
    return out;
  });
}
function projectDoc(view) {
  const d = view.doc;
  const viewDef = view.viewId ? (d.views ?? []).find((v) => v.id === view.viewId) : d.views && d.views.length === 1 ? d.views[0] : void 0;
  const segments = relationSegments(view.layout, d, viewDef);
  const elementStatus2 = /* @__PURE__ */ new Map();
  for (const e of d.elements ?? [])
    elementStatus2.set(e.id, e.impl_status ?? "implemented");
  return {
    key: view.viewId ? `${d.id}#${view.viewId}` : d.id,
    docId: d.id,
    viewId: view.viewId ?? null,
    defaultViewId: d.views && d.views.length ? d.views[0].id : null,
    title: view.viewTitle ?? d.meta?.title ?? d.id,
    group: docGroup(view),
    purpose: d.meta?.purpose ?? "",
    nonGoals: d.meta?.non_goals ?? [],
    rev: d.meta?.rev ?? 0,
    profile: d.profile,
    size: { width: view.layout.width, height: view.layout.height },
    anchors: anchors(view.layout),
    centers: centers(view.layout, segments),
    segments,
    positions: Object.fromEntries(
      Object.entries(view.layout.nodes).map(([id, r]) => [id, [r.x, r.y]])
    ),
    elements: (d.elements ?? []).map((e) => {
      const status = e.impl_status ?? "implemented";
      const explicit = e.impl_status !== void 0;
      const out = {
        id: e.id,
        kind: e.kind,
        name: e.name,
        summary: e.summary,
        tech: e.tech ?? ""
      };
      if (explicit || status !== "implemented") {
        out.implStatus = status;
        out.implStatusExplicit = explicit;
      }
      const evidence = projectEvidence(e.evidence);
      if (evidence)
        out.evidence = evidence;
      return out;
    }),
    relations: (d.relations ?? []).map((r) => {
      const out = {
        id: r.id,
        kind: r.kind,
        from: r.from,
        to: r.to,
        summary: r.summary
      };
      let status;
      let explicit;
      if (r.impl_status !== void 0) {
        status = r.impl_status;
        explicit = true;
      } else {
        status = weakerImplStatus(
          elementStatus2.get(r.from) ?? "implemented",
          elementStatus2.get(r.to) ?? "implemented"
        );
        explicit = false;
      }
      if (explicit || status !== "implemented") {
        out.implStatus = status;
        out.implStatusExplicit = explicit;
      }
      const evidence = projectEvidence(r.evidence);
      if (evidence)
        out.evidence = evidence;
      return out;
    }),
    annotations: (d.annotations ?? []).map((a) => ({
      id: a.id,
      target: a.target,
      type: a.type,
      severity: a.severity,
      title: a.title,
      body: a.body ?? "",
      status: a.status,
      author: a.author,
      aiHint: a.ai_hint ?? ""
    }))
  };
}
var SCRIPT = `
(function(){
  "use strict";
  var SVGNS = "http://www.w3.org/2000/svg";
  var DATA = JSON.parse(document.getElementById("covenant-data").textContent);
  var STORE = "covenant:viewer:v1";
  var current = DATA.docs.length ? DATA.docs[0].id : null;
  var selected = null;
  var editing = false;
  // \u7F16\u8F91\u6682\u5B58\u6309 docId \u5206\u6876\uFF1A{ [docId]: { [path]: op } }\uFF0C\u907F\u514D A \u56FE\u7684 ops \u6DF7\u8FDB B \u56FE\u7684 edits.json
  var editOps = {};
  var pendingDiff = null;
  var nodeDrag = null;
  var editingAnn = null;
  var local = load();
  // \u2014\u2014 \u591A\u5C0F\u7A97\u72B6\u6001 \u2014\u2014
  // wins: \u6253\u5F00\u4E2D\u7684\u7A97\u53E3\uFF08hover \u9884\u89C8 / \u70B9\u51FB\u4FDD\u7559 / \u{1F4CC} \u9489\u4F4F \u4E09\u79CD\u6001\uFF09\uFF1Bel \u590D\u7528 #inspector \u4F5C\u4E3A\u4E3B\u7A97
  var wins = [];
  var winSeq = 0;
  var zSeq = 0;
  var primaryEl = document.getElementById("inspector");
  var guidesEl = document.getElementById("insp-guides");
  var COLORS = ["#2563eb","#dc2626","#059669","#d97706","#7c3aed","#db2777","#0891b2","#65a30d"];
  var colorSeq = 0;
  var HOVER_CLOSE_MS = 120;
${SCRIPT_STATE}

  // ===== \u591A\u5C0F\u7A97 / \u540C\u8272\u5F15\u5BFC\u7EBF / \u5F69\u8272\u951A\u70B9\u9AD8\u4EAE =====
  function currentSvg(){
    var docs = document.querySelectorAll(".doc");
    for (var i=0;i<docs.length;i++) if (!docs[i].hidden) return docs[i].querySelector("svg");
    return null;
  }
  function shapeOf(kind, id){
    var svg = currentSvg();
    if (!svg) return null;
    var list = svg.querySelectorAll(kind === "element" ? ".node" : ".edge");
    for (var i=0;i<list.length;i++) if (list[i].getAttribute("data-id") === id) return list[i];
    return null;
  }
  // \u2014\u2014 \u591A\u6BB5\u8FB9\u51E0\u4F55\uFF08\u6765\u81EA build \u671F projectDoc.segments\uFF09\u2014\u2014
  function segGeom(doc, id){ return doc && doc.segments ? doc.segments[id] : null; }
  function segCount(doc, id){ var g = segGeom(doc, id); return g ? g.segmentCount : 1; }
  function segMid(doc, id, k){
    var g = segGeom(doc, id);
    if (!g || k == null || k < 0 || k + 1 >= g.points.length) return null;
    var a = g.points[k], b = g.points[k + 1];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  // \u8FD0\u884C\u65F6\u6CE8\u5165\u900F\u660E\u6BB5\u70ED\u533A\uFF08\u4E0D\u6539\u9759\u6001 SVG\uFF0C\u9EC4\u91D1\u56FE\u4E0D\u53D8\uFF09
  function ensureSegHits(doc){
    var svg = currentSvg();
    if (!svg || !doc || !doc.segments) return;
    var edges = svg.querySelectorAll(".edge[data-id]");
    for (var i=0;i<edges.length;i++){
      var el = edges[i];
      var id = el.getAttribute("data-id");
      var olds = el.querySelectorAll(".seg-hit");
      for (var o=0;o<olds.length;o++) olds[o].parentNode.removeChild(olds[o]);
      var g = doc.segments[id];
      if (!g) continue;
      for (var k=0;k+1<g.points.length;k++){
        var a = g.points[k], b = g.points[k + 1];
        var p = document.createElementNS(SVGNS, "path");
        p.setAttribute("class", "seg-hit");
        p.setAttribute("data-seg", String(k));
        p.setAttribute("d", "M" + a[0] + " " + a[1] + "L" + b[0] + " " + b[1]);
        p.setAttribute("fill", "none");
        p.setAttribute("stroke", "transparent");
        p.setAttribute("stroke-width", "10");
        p.setAttribute("pointer-events", "stroke");
        bindSegHit(p, id, k);
        el.appendChild(p);
      }
    }
  }
  function bindSegHit(path, id, k){
    path.addEventListener("click", function(ev){
      ev.stopPropagation();
      if (moved) { moved = false; return; }
      if (pointerSuppressed()) return;
      closeOtherHoverWins("relation", id, k);
      openWindow("relation", id, "clicked", { x: ev.clientX, y: ev.clientY }, k);
    });
    path.addEventListener("pointerenter", function(ev){
      // \u753B\u5E03\u5E73\u79FB/\u5C0F\u7A97\u62D6\u62FD\u671F\u95F4\u6307\u9488\u626B\u8FC7\u6BB5\u70ED\u533A\u4E0D\u5F97\u5F39\u60AC\u6D6E\u7A97\uFF08\u4E0E\u8282\u70B9 pointerenter \u540C\u4E00\u5B88\u536B\uFF09
      if (pointerSuppressed()) return;
      closeOtherHoverWins("relation", id, k);
      var w = findWin("relation", id, k);
      if (w){ clearTimeout(w.closeTimer); return; }
      openWindow("relation", id, "hover", { x: ev.clientX, y: ev.clientY }, k);
    });
    path.addEventListener("pointerleave", function(ev){
      // \u6307\u9488\u79FB\u5165\u7A97\u53E3\u672C\u4F53/\u53E6\u4E00\u4E2A\u7A97\u53E3\u65F6\u4E0D\u7B97\u79BB\u5F00\uFF08\u9632 hover \u7A97\u8FB9\u754C\u632F\u8361\u95EA\u70C1\uFF09
      var rt = ev.relatedTarget;
      if (rt && rt.closest && rt.closest(".cvn-win")) return;
      var w = findWin("relation", id, k);
      if (w) scheduleHoverClose(w);
    });
  }
  // \u60AC\u505C\u9884\u89C8\u662F\u77AC\u6001\u7684\uFF1A\u8FDB\u5165\u65B0\u5BF9\u8C61\u65F6\u7ACB\u5373\u6536\u6389\u522B\u7684 hover \u7A97\uFF08\u70B9\u51FB/\u9489\u4F4F\u7A97\u4E0D\u53D7\u5F71\u54CD\uFF09
  function closeOtherHoverWins(kind, id, segment){
    for (var i=wins.length-1;i>=0;i--){
      var w = wins[i];
      if (w.state !== "hover" || w.pinned) continue;
      if (w.kind === kind && w.targetId === id && w.segment === segment) continue;
      closeWin(w);
    }
  }
  function findWin(kind, id, segment){
    var seg = segment == null ? null : segment;
    for (var i=wins.length-1;i>=0;i--){
      if (wins[i].kind === kind && wins[i].targetId === id && wins[i].segment === seg) return wins[i];
    }
    return null;
  }
  function activeWin(){ return wins.length ? wins[wins.length-1] : null; }
  function primaryBusy(){ for (var i=0;i<wins.length;i++) if (wins[i].el === primaryEl) return true; return false; }
  function acquireWinEl(){
    if (!primaryBusy()) return primaryEl;
    var el = document.createElement("div");
    el.className = "cvn-win"; el.hidden = true;
    (primaryEl.parentNode || document.body).appendChild(el);
    return el;
  }
  // 8 \u8272\u786E\u5B9A\u6027\u8C03\u8272\u677F\uFF1A\u4F18\u5148\u53D6\u5F53\u524D\u672A\u88AB\u5360\u7528\u7684\u989C\u8272\uFF0C\u5360\u6EE1\u540E\u5FAA\u73AF
  function colorFor(){
    var used = {};
    for (var i=0;i<wins.length;i++) used[wins[i].color] = 1;
    for (var j=0;j<COLORS.length;j++){
      var idx = (colorSeq + j) % COLORS.length;
      if (!used[COLORS[idx]]) { colorSeq = idx + 1; return COLORS[idx]; }
    }
    var c = COLORS[colorSeq % COLORS.length]; colorSeq = (colorSeq + 1) % COLORS.length; return c;
  }
  function colorInUse(color){
    for (var i=0;i<wins.length;i++) if (wins[i].color === color) return true;
    return false;
  }
  function hoverKeyOf(kind, id, segment){
    return kind + "|" + id + "|" + (segment == null ? "" : segment);
  }
  function rememberHoverColor(w){
    var now = Date.now();
    hoverColorMemo[hoverKeyOf(w.kind, w.targetId, w.segment)] = { color: w.color, ts: now };
    // \u987A\u624B\u6E05\u7406\u8FC7\u671F\u8BB0\u5FC6\uFF0C\u907F\u514D\u65E0\u9650\u589E\u957F
    for (var mk in hoverColorMemo){
      if (Object.prototype.hasOwnProperty.call(hoverColorMemo, mk) && now - hoverColorMemo[mk].ts > 10000) delete hoverColorMemo[mk];
    }
  }
  function stripIds(el){
    var list = el.querySelectorAll("[id]");
    for (var i=0;i<list.length;i++) list[i].removeAttribute("id");
  }
  function fieldOf(w, name){ return w.el.querySelector('[data-field="' + name + '"]'); }
  function fieldVal(w, name){ var el = fieldOf(w, name); return el ? String(el.value) : ""; }
  function positionWin(w, at){
    var el = w.el;
    var parent = el.offsetParent || document.body;
    var pr = parent.getBoundingClientRect();
    var ww = el.offsetWidth || 360, hh = el.offsetHeight || 320;
    // \u7EA7\u8054\u504F\u79FB\uFF0C\u907F\u514D\u65B0\u7A97\u4E0E\u73B0\u5B58\u7A97\u5B8C\u5168\u91CD\u53E0
    var off = 18 * ((wins.length - 1) % 8);
    var cx = at && isFinite(at.x) ? at.x : 140 + off;
    var cy = at && isFinite(at.y) ? at.y : 120 + off;
    var maxL = (parent.clientWidth || window.innerWidth || 1024) - ww - 8;
    var maxT = (parent.clientHeight || window.innerHeight || 768) - hh - 8;
    var left = cx - pr.left + 16 + off;
    var top = cy - pr.top + 12 + off;
    el.style.left = Math.max(8, Math.min(left, Math.max(8, maxL))) + "px";
    el.style.top = Math.max(8, Math.min(top, Math.max(8, maxT))) + "px";
  }
  function syncHighlights(){
    var old = document.querySelectorAll(".node.hl, .edge.hl");
    for (var i=0;i<old.length;i++){ old[i].classList.remove("hl"); old[i].style.removeProperty("--hl"); }
    for (var j=0;j<wins.length;j++){
      var el = shapeOf(wins[j].kind, wins[j].targetId);
      if (!el) continue;
      el.classList.add("hl");
      el.style.setProperty("--hl", wins[j].color);
    }
  }
  function anchorOf(w){
    var doc = currentDoc();
    if (!doc) return null;
    if (w.kind === "relation" && w.segment != null){
      var sm = segMid(doc, w.targetId, w.segment);
      if (sm) return sm;
    }
    var src = doc.centers && doc.centers[w.kind === "element" ? "elements" : "relations"];
    var p = src && src[w.targetId];
    if (!p){
      var fb = w.kind === "element" ? (doc.anchors && doc.anchors.elements) : (doc.anchors && doc.anchors.relations);
      p = fb && fb[w.targetId];
    }
    return p || null;
  }
  // \u4ECE\u7A97\u53E3\u6700\u8FD1\u8FB9\u4E2D\u70B9\u8FDE\u5230\u951A\u70B9\uFF08\u5143\u7D20\u4E2D\u5FC3 / \u6574\u8FB9\u5F27\u957F\u4E2D\u70B9 / \u6BB5\u4E2D\u70B9\uFF09\uFF1B\u5750\u6807\u5DF2\u6362\u7B97\u5230 main \u5BB9\u5668\u5750\u6807\u7CFB
  function guidePoints(w){
    var a = anchorOf(w);
    if (!a) return null;
    var el = w.el;
    var tvx = tx + a[0] * scale, tvy = ty + a[1] * scale;
    var wx = parseFloat(el.style.left) || 0, wy = parseFloat(el.style.top) || 0;
    var ww = el.offsetWidth || 360, wh = el.offsetHeight || 320;
    var cx = wx + ww / 2, cy = wy + wh / 2;
    var dx = tvx - cx, dy = tvy - cy;
    var sx, sy;
    if (Math.abs(dx) * wh >= Math.abs(dy) * ww){ sx = dx < 0 ? wx : wx + ww; sy = cy; }
    else { sx = cx; sy = dy < 0 ? wy : wy + wh; }
    return [sx, sy, tvx, tvy];
  }
  function round1(v){ return String(Math.round(v * 10) / 10); }
  function updateGuides(){
    if (!guidesEl) return;
    var keep = {};
    for (var i=0;i<wins.length;i++){
      var w = wins[i], pts = guidePoints(w);
      if (!pts){
        if (w.line && w.line.parentNode) w.line.parentNode.removeChild(w.line);
        w.line = null;
        continue;
      }
      if (!w.line){
        w.line = document.createElementNS(SVGNS, "line");
        w.line.setAttribute("data-win", w.id);
        w.line.setAttribute("stroke-linecap", "round");
        guidesEl.appendChild(w.line);
      }
      w.line.setAttribute("x1", round1(pts[0]));
      w.line.setAttribute("y1", round1(pts[1]));
      w.line.setAttribute("x2", round1(pts[2]));
      w.line.setAttribute("y2", round1(pts[3]));
      w.line.setAttribute("stroke", w.color);
      keep[w.id] = 1;
    }
    var lines = guidesEl.querySelectorAll("line");
    for (var j=lines.length-1;j>=0;j--){ if (!keep[lines[j].getAttribute("data-win")]) lines[j].parentNode.removeChild(lines[j]); }
    // svg \u5143\u7D20\u6CA1\u6709 HTMLElement \u7684 hidden \u5C5E\u6027\uFF0C\u5FC5\u987B\u7528 attribute \u63A7\u5236\uFF0C\u5426\u5219\u5F15\u5BFC\u7EBF\u6C38\u8FDC\u4E0D\u663E\u793A
    if (wins.length === 0) guidesEl.setAttribute("hidden", "");
    else guidesEl.removeAttribute("hidden");
    var wrapEl = document.getElementById("stage-wrap");
    guidesEl.setAttribute("width", String((wrapEl && wrapEl.clientWidth) || 1024));
    guidesEl.setAttribute("height", String((wrapEl && wrapEl.clientHeight) || 768));
  }
  function colorAlpha(hex, alpha){
    var h = String(hex || "").replace("#", "");
    if (h.length !== 6) return "rgba(37,99,235," + alpha + ")";
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }
  function paintWin(w){
    w.el.setAttribute("data-color", w.color);
    w.el.style.borderColor = w.color;
    var head = w.el.querySelector(".insp-head");
    if (head){
      head.style.borderBottomColor = w.color;
      head.style.boxShadow = "inset 4px 0 0 0 " + w.color;
      // \u6807\u9898\u6761\u7528\u8BE5\u7A97\u989C\u8272\u7684\u6D45\u8272\u6E10\u67D3\uFF0C\u8FB9\u6846/\u6807\u9898\u6761/\u5F15\u5BFC\u7EBF/\u951A\u70B9\u9AD8\u4EAE\u4FDD\u6301\u540C\u8272
      head.style.background = "linear-gradient(90deg, " + colorAlpha(w.color, 0.16) + ", #f8fafc 62%)";
    }
  }
  function winOfEl(el){
    for (var i=0;i<wins.length;i++) if (wins[i].el === el) return wins[i];
    return null;
  }
  function movedIntoWindow(rt){ return rt && rt.closest && rt.closest(".cvn-win"); }
  /**
   * \u7A97\u53E3\u6839\u5143\u7D20\u7EA7\u76D1\u542C\u53EA\u88C5\u4E00\u6B21\uFF08\u4E3B\u7A97 #inspector \u4F1A\u88AB\u53CD\u590D\u590D\u7528\uFF09\u3002
   * \u7EDD\u5BF9\u4E0D\u80FD\u6BCF\u6B21 renderWin \u90FD addEventListener\uFF1A\u65E7\u95ED\u5305\u4F1A\u968F\u4E3B\u7A97\u5143\u7D20\u5B58\u6D3B\uFF0C
   * \u5173\u95ED\u540E\u4ECD\u88AB\u89E6\u53D1 \u2192 activateWin \u628A\u5DF2\u5173\u95ED\u7684"\u5E7D\u7075\u7A97"\u585E\u56DE wins \u2192 \u6B8B\u7559\u9AD8\u4EAE/\u5F15\u5BFC\u7EBF\u3002
   */
  function ensureWinElListeners(el){
    if (el.getAttribute("data-bind") === "1") return;
    el.setAttribute("data-bind", "1");
    el.addEventListener("pointerdown", function(){
      var cur = winOfEl(el);
      if (cur) activateWin(cur);
    });
    el.addEventListener("pointerenter", function(){
      var cur = winOfEl(el);
      if (cur && cur.state === "hover") clearTimeout(cur.closeTimer);
    });
    el.addEventListener("pointerleave", function(ev){
      var cur = winOfEl(el);
      if (!cur || cur.state !== "hover") return;
      // \u6307\u9488\u53EA\u662F\u79FB\u56DE\u951A\u5B9A\u5BF9\u8C61/\u53E6\u4E00\u4E2A\u7A97\u53E3 \u2192 \u4ECD\u5728 hover \u533A\u57DF\u5185\uFF0C\u4E0D\u5173\u95ED\uFF08\u9632\u8FB9\u754C\u632F\u8361\u95EA\u70C1\uFF09
      if (movedIntoWindow(ev.relatedTarget)) return;
      var anchorShape = shapeOf(cur.kind, cur.targetId);
      if (anchorShape && ev.relatedTarget && anchorShape.contains(ev.relatedTarget)) return;
      scheduleHoverClose(cur);
    });
  }
  function activateWin(w){
    var idx = wins.indexOf(w);
    if (idx < 0) return; // \u5DF2\u5173\u95ED\u7684\u7A97\u53E3\u4E0D\u518D\u590D\u6D3B\uFF08\u9632\u5E7D\u7075\u9AD8\u4EAE/\u5F15\u5BFC\u7EBF\uFF09
    if (wins[wins.length-1] !== w){ wins.splice(idx, 1); wins.push(w); }
    // \u70B9\u51FB\u7F6E\u9876\uFF1A\u4EC5\u5F53\u4E0D\u5728 DOM \u672B\u5C3E\u65F6\u79FB\u52A8\uFF08\u907F\u514D\u8F93\u5165\u6846\u6BCF\u70B9\u4E00\u6B21\u5C31\u91CD\u6392\u5BFC\u81F4\u5931\u7126\uFF09
    var parent = w.el.parentNode;
    if (parent && parent.lastElementChild !== w.el) parent.appendChild(w.el);
    w.el.style.zIndex = String(20 + (++zSeq % 1000));
    selected = { kind: w.kind, id: w.targetId, segment: w.segment };
    syncHighlights();
    updateGuides();
  }
  function closeWin(w){
    clearTimeout(w.closeTimer);
    if (w.state === "hover" && !w.pinned) rememberHoverColor(w);
    var idx = wins.indexOf(w);
    if (idx >= 0) wins.splice(idx, 1);
    if (w.line && w.line.parentNode) w.line.parentNode.removeChild(w.line);
    w.line = null;
    if (w.el === primaryEl){
      w.el.hidden = true; w.el.innerHTML = "";
      w.el.removeAttribute("data-win"); w.el.removeAttribute("data-color");
      w.el.removeAttribute("data-kind"); w.el.removeAttribute("data-target");
      w.el.removeAttribute("data-segment");
      w.el.style.borderColor = "";
    } else if (w.el.parentNode){
      w.el.parentNode.removeChild(w.el);
    }
    if (selected && selected.kind === w.kind && selected.id === w.targetId && selected.segment === w.segment){
      var top = activeWin();
      selected = top ? { kind: top.kind, id: top.targetId, segment: top.segment } : null;
    }
    if (!wins.length){
      var sel = document.querySelectorAll(".sel");
      for (var i=0;i<sel.length;i++) sel[i].classList.remove("sel");
    }
    syncHighlights();
    updateGuides();
  }
  function closeUnpinned(){
    for (var i=wins.length-1;i>=0;i--) if (!wins[i].pinned) closeWin(wins[i]);
  }
  function closeAll(){ for (var i=wins.length-1;i>=0;i--) closeWin(wins[i]); }
  function openWindow(kind, id, state, at, segment){
    var seg = segment == null ? null : segment;
    var w = findWin(kind, id, seg);
    if (w){
      clearTimeout(w.closeTimer);
      if (state === "clicked" && w.state === "hover"){ w.state = "clicked"; renderWin(w); }
      activateWin(w);
      return w;
    }
    var el = acquireWinEl();
    // hover \u9884\u89C8\u82E5\u521A\u88AB\u540C\u76EE\u6807\u5173\u95ED\u8FC7\uFF0C\u590D\u7528\u4E0A\u6B21\u989C\u8272\uFF08\u4E0D\u91CD\u65B0\u5206\u914D \u2192 \u4E0D\u4F1A\u95EA\u8272\uFF09
    var memo = state === "hover" ? hoverColorMemo[hoverKeyOf(kind, id, seg)] : null;
    var color = memo && Date.now() - memo.ts < 400 && !colorInUse(memo.color) ? memo.color : colorFor();
    w = { id: "w" + (++winSeq), kind: kind, targetId: id, segment: seg, color: color, state: state, pinned: false, formOpen: false, formScope: seg == null ? "edge" : "segment", el: el, line: null, closeTimer: 0 };
    wins.push(w);
    el.hidden = false;
    el.className = "cvn-win";
    el.setAttribute("data-win", w.id);
    el.setAttribute("data-kind", kind);
    el.setAttribute("data-target", id);
    if (seg != null) el.setAttribute("data-segment", String(seg));
    else el.removeAttribute("data-segment");
    el.setAttribute("data-color", color);
    el.style.borderColor = color;
    ensureWinElListeners(el);
    positionWin(w, at);
    renderWin(w);
    activateWin(w);
    return w;
  }
  // \u60AC\u505C\u9884\u89C8\uFF1A\u79BB\u5F00\u5F62\u72B6\u540E\u5EF6\u65F6\u5173\u95ED\uFF1B\u8FDB\u5165\u7A97\u53E3/\u518D\u6B21\u60AC\u505C\u4F1A\u53D6\u6D88\u8BA1\u65F6
  function scheduleHoverClose(w){
    if (!w || w.state !== "hover" || w.pinned) return;
    clearTimeout(w.closeTimer);
    w.closeTimer = setTimeout(function(){ if (w.state === "hover" && !w.pinned) closeWin(w); }, HOVER_CLOSE_MS);
  }

  var searchInput = document.getElementById("views-search");
  if (searchInput) {
    searchInput.addEventListener("input", function() {
      var q = this.value.toLowerCase();
      var groups = document.querySelectorAll("#views .views-group");
      for (var g = 0; g < groups.length; g++) {
        var btns = groups[g].querySelectorAll(".views-doc");
        var visible = 0;
        for (var b = 0; b < btns.length; b++) {
          var match = !q || btns[b].textContent.toLowerCase().includes(q);
          btns[b].style.display = match ? "" : "none";
          if (match) visible++;
        }
        var title = groups[g].querySelector(".views-group-title");
        if (title) title.style.display = visible > 0 ? "" : "none";
      }
    });
  }
  function switchDoc(id){
    current = id; selected = null;
    // \u5207\u56FE\u5FC5\u987B\u6E05\u6389\u5168\u90E8\u5C0F\u7A97\u7684\u77AC\u6001\uFF1A\u6279\u6CE8\u5185\u8054\u7F16\u8F91\u6B8B\u7559 + \u9489\u4F4F\uFF08\u5426\u5219\u56DE\u6765\u65F6\u8868\u5355\u4F1A"\u81EA\u52A8\u590D\u73B0"\u3001\u7A97\u53E3\u88AB\u9690\u5F0F\u9489\u6B7B\uFF09
    editingAnn = null;
    closeAll();
    var docs = document.querySelectorAll(".doc");
    for (var i=0;i<docs.length;i++) docs[i].hidden = docs[i].getAttribute("data-doc") !== id;
    var btns = document.querySelectorAll("#views button");
    for (var j=0;j<btns.length;j++) btns[j].className = btns[j].getAttribute("data-doc") === id ? "views-doc on" : "views-doc";
    var doc = currentDoc();
    // \u9AD8\u4EAE\u5F53\u524D view \u6240\u5728\u5206\u7EC4\u6807\u9898\uFF08\u5206\u7EC4\u9ED8\u8BA4\u5168\u90E8\u5C55\u5F00\uFF0C\u4E0D\u6298\u53E0\uFF09
    var groups = document.querySelectorAll(".views-group");
    for (var g=0; g<groups.length; g++){
      groups[g].className = doc && groups[g].getAttribute("data-group") === doc.group ? "views-group on" : "views-group";
    }
    renderInspector(null, null);
    ensureSegHits(doc);
    drawBadges(doc);
    updateHeader();
    updateEditPending(); refreshElemPendingUi(); refreshRelPendingUi();
    fitView();
  }

  function counts(doc){
    var map = {};
    var list = visibleAnns(doc);
    for (var i=0;i<list.length;i++){
      var a = list[i];
      var st = effStatus(doc, a);
      if (st !== "open" && st !== "ack") continue;
      var t = a.target || {};
      if (!t.kind || !t.id) continue;
      // \u5173\u7CFB\u6309 (id, segment) \u5206\u5F00\u8BA1\u6570\uFF1A\u6574\u8FB9 "" / \u7B2C k \u6BB5 "k"
      var seg = t.kind === "relation" && t.segment != null ? String(t.segment) : "";
      var k = t.kind + "|" + t.id + "|" + seg;
      map[k] = (map[k] || 0) + 1;
    }
    return map;
  }

  function badgePos(doc, kind, id, seg){
    if (kind === "element") return doc.anchors.elements[id];
    if (seg === "" || seg == null) return doc.anchors.relations[id];
    return segMid(doc, id, Number(seg));
  }

  function drawBadges(doc){
    var svg = document.querySelector('.doc[data-doc="' + doc.key + '"] svg');
    if (!svg) return;
    var old = svg.querySelector("#cvn-badges");
    if (old) old.parentNode.removeChild(old);
    var g = document.createElementNS(SVGNS, "g");
    g.setAttribute("id", "cvn-badges");
    var c = counts(doc);
    for (var key in c){
      if (!Object.prototype.hasOwnProperty.call(c, key)) continue;
      var parts = key.split("|"), kind = parts[0], id = parts[1], seg = parts[2];
      var pos = badgePos(doc, kind, id, seg);
      if (!pos) continue;
      var circle = document.createElementNS(SVGNS, "circle");
      circle.setAttribute("cx", pos[0]); circle.setAttribute("cy", pos[1]); circle.setAttribute("r", "10");
      circle.setAttribute("fill", "#dc2626"); circle.setAttribute("stroke", "#fff"); circle.setAttribute("stroke-width", "1.5");
      circle.setAttribute("data-kind", kind);
      circle.setAttribute("data-id", id);
      if (kind === "relation" && seg !== "") circle.setAttribute("data-seg", seg);
      var text = document.createElementNS(SVGNS, "text");
      text.setAttribute("x", pos[0]); text.setAttribute("y", pos[1] + 3.6);
      text.setAttribute("text-anchor", "middle"); text.setAttribute("font-size", "10.5");
      text.setAttribute("font-weight", "700"); text.setAttribute("fill", "#fff");
      text.textContent = String(c[key]);
      g.appendChild(circle); g.appendChild(text);
    }
    svg.appendChild(g);
  }

  function updateHeader(){
    var doc = currentDoc();
    var n = doc ? pendingCount(doc) : 0;
    var el = document.getElementById("pending");
    if (el) el.textContent = "\u672A\u5BFC\u51FA\u6539\u52A8 " + n;
    updateEditPending();
    var annSaveBtn = document.getElementById("btn-ann-save");
    if (annSaveBtn) annSaveBtn.hidden = !(window.__CVN_EDIT__ && window.__CVN_EDIT__.patchEndpoint && n > 0);
  }

  // \u6309\u7A97\u53E3\u8303\u56F4\u53D6\u6279\u6CE8\uFF1Asegment == null \u2192 \u6574\u6761\u8FB9/\u5143\u7D20\uFF1Bk \u2192 \u4EC5\u8BE5\u6BB5
  function annsForScope(doc, kind, id, segment){
    var seg = segment == null ? null : segment;
    return allAnns(doc).filter(function(a){
      var t = a.target || {};
      if (t.kind !== kind || t.id !== id) return false;
      var aSeg = t.segment == null ? null : t.segment;
      return aSeg === seg;
    });
  }
  function visibleAnnsForScope(doc, kind, id, segment){
    return annsForScope(doc, kind, id, segment)
      .filter(function(a){ return !isAnnDeleted(doc, a.id); })
      .map(function(a){ return effAnn(doc, a); });
  }

  function transitions(st){
    if (st === "open") return ["ack", "resolved", "wontfix"];
    if (st === "ack") return ["resolved", "wontfix", "open"];
    if (st === "resolved" || st === "wontfix") return ["open"];
    return [];
  }
  function statusLabel(s){
    if (s === "ack") return "\u786E\u8BA4";
    if (s === "resolved") return "\u5DF2\u89E3\u51B3";
    if (s === "wontfix") return "\u4E0D\u4FEE";
    if (s === "open") return "\u91CD\u65B0\u6253\u5F00";
    return s;
  }
  function statusButtons(id, st){
    var t = transitions(st), out = '<div class="acts">';
    for (var i=0;i<t.length;i++){
      out += '<button data-act="' + t[i] + '" data-id="' + esc(id) + '">' + statusLabel(t[i]) + '</button>';
    }
    return out + '</div>';
  }
  var undoStack = [];
  function pushUndo(fn){ undoStack.push(fn); if (undoStack.length > 20) undoStack.shift(); }
  function refreshDocUi(){ var doc = currentDoc(); if (!doc) return; drawBadges(doc); updateHeader(); }
  function deleteAnn(id){
    var doc = currentDoc();
    if (!doc) return;
    var l = localFor(doc.docId);
    var idx = -1;
    for (var i = 0; i < l.add.length; i++) if (l.add[i].id === id) idx = i;
    if (idx >= 0) {
      var removed = l.add.splice(idx, 1)[0];
      save(); refreshDocUi(); renderSelected();
      pushUndo(function(){ localFor(doc.docId).add.splice(idx, 0, removed); save(); refreshDocUi(); renderSelected(); });
      showUndoToast("\u5DF2\u5220\u9664\u672C\u5730\u6279\u6CE8", "\u64A4\u9500");
      return;
    }
    if (l.deleted.indexOf(id) < 0) l.deleted.push(id);
    save(); refreshDocUi(); renderSelected();
    pushUndo(function(){ var ll = localFor(doc.docId); ll.deleted = ll.deleted.filter(function(x){ return x !== id; }); save(); refreshDocUi(); renderSelected(); });
    showUndoToast("\u5DF2\u79FB\u5165\u56DE\u6536\u6876\uFF08\u5BFC\u51FA\u65F6\u751F\u6210 remove\uFF09", "\u64A4\u9500");
  }
  function saveAnnEdit(id, w){
    var doc = currentDoc();
    if (!doc || !w) return;
    var l = localFor(doc.docId);
    var values = {
      type: fieldVal(w, "ae-type"),
      severity: fieldVal(w, "ae-sev"),
      title: fieldVal(w, "ae-title").trim(),
      body: fieldVal(w, "ae-body"),
      aiHint: fieldVal(w, "ae-hint"),
    };
    if (!values.title) { alert("\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A"); return; }
    var idx = -1;
    for (var i = 0; i < l.add.length; i++) if (l.add[i].id === id) idx = i;
    if (idx >= 0) {
      for (var k in values) if (Object.prototype.hasOwnProperty.call(values, k)) l.add[idx][k] = values[k];
    } else {
      l.edited[id] = values;
    }
    editingAnn = null;
    save(); refreshDocUi(); renderWin(w);
    showToast("\u6279\u6CE8\u5DF2\u66F4\u65B0\uFF08\u5BFC\u51FA\u8865\u4E01\u751F\u6548\uFF09");
  }
  function restoreAnn(id){
    var doc = currentDoc();
    if (!doc) return;
    var l = localFor(doc.docId);
    l.deleted = l.deleted.filter(function(x){ return x !== id; });
    save(); refreshDocUi(); renderSelected();
    pushUndo(function(){ localFor(doc.docId).deleted.push(id); save(); refreshDocUi(); renderSelected(); });
    showUndoToast("\u5DF2\u6062\u590D\u6279\u6CE8", "\u64A4\u9500");
  }
  function undoLast(){
    var fn = undoStack.pop();
    if (fn) { fn(); showToast("\u5DF2\u64A4\u9500"); }
  }
  function showUndoToast(msg, label){
    var tip = document.getElementById("toast");
    if (!tip) { tip = document.createElement("div"); tip.id = "toast"; document.body.appendChild(tip); }
    tip.innerHTML = '<span>' + esc(msg) + '</span><button id="toast-undo">' + esc(label) + '</button>';
    tip.className = "show undoable";
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function(){ tip.className = ""; tip.textContent = ""; }, 3200);
    var ub = document.getElementById("toast-undo");
    if (ub) ub.addEventListener("click", function(ev){ ev.stopPropagation(); tip.className = ""; undoLast(); });
  }

  function setStatus(annId, status, w){
    var doc = currentDoc();
    if (!doc) return;
    localFor(doc.docId).status[annId] = status;
    save();
    drawBadges(doc);
    updateHeader();
    if (w) renderWin(w);
  }

  function renderInspector(kind, id, segment){
    // \u517C\u5BB9\u65E7\u8C03\u7528\uFF1Anull \u8868\u793A\u6E05\u7A7A\u5168\u90E8\u7A97\u53E3\uFF1B\u5426\u5219\u5B9A\u4F4D/\u521B\u5EFA\u5BF9\u5E94\u7A97\u53E3\u5E76\u91CD\u7ED8
    if (!id){ closeAll(); return; }
    var w = findWin(kind, id, segment);
    if (!w){ openWindow(kind, id, "clicked", null, segment); return; }
    renderWin(w);
  }
  function renderSelected(){
    if (!selected){ closeAll(); return; }
    renderInspector(selected.kind, selected.id, selected.segment);
  }

  function renderAnnItems(doc, list){
    var html = '';
    for (var i=0;i<list.length;i++){
      var a = list[i];
      var st = effStatus(doc, a);
      var isEditingThis = editingAnn === a.id;
      var localChanged = localFor(doc.docId).status[a.id] ? ' \xB7 \u672C\u5730\u6539\u4E3A ' + st : '';
      html += '<li' + (isEditingThis ? ' class="editing"' : '') + '><div><span class="chip ' + esc(a.severity) + '">' + esc(a.severity) + '</span><span class="chip type">' + esc(a.type) + '</span><span class="hint">' + esc(st) + ' \xB7 ' + esc(a.author) + esc(localChanged) + '</span></div>';
      html += '<div class="ann-title">' + esc(a.title) + '</div>';
      if (a.body) html += '<div class="ann-body">' + esc(a.body) + '</div>';
      if (a.aiHint) html += '<div class="ann-hint"><b>AI \u6307\u4EE4\uFF1A</b>' + esc(a.aiHint) + '</div>';
      html += '<button class="del-ann" data-id="' + esc(a.id) + '" title="\u5220\u9664\u6279\u6CE8\uFF08\u53EF\u64A4\u9500/\u56DE\u6536\u6876\uFF09">\xD7</button>';
      html += '<button class="edit-ann" data-id="' + esc(a.id) + '">\u7F16\u8F91</button>';
      html += statusButtons(a.id, st);
      html += '</li>';
    }
    return html;
  }

  // \u5B9E\u73B0\u72B6\u6001 chip + \u7ED3\u6784\u5316\u8BC1\u636E\uFF08\u4EC5\u5C0F\u7A97\u5185\u5C55\u793A\uFF0C\u4E0D\u753B\u8FDB SVG\uFF09
  function implStatusChip(status){
    var st = status || "implemented";
    return '<span class="impl-chip impl-' + esc(st) + '">' + esc(st) + '</span>';
  }
  function implStatusRow(obj){
    var out = '<div class="kv"><b>\u5B9E\u73B0</b>' + implStatusChip(obj.implStatus);
    if (obj.implStatusExplicit === false) out += '<span class="impl-note">\uFF08\u7EE7\u627F\u81EA\u7AEF\u70B9\uFF09</span>';
    return out + '</div>';
  }
  function renderEvidence(evidence){
    if (!evidence || !evidence.length) return '';
    var out = '<h3 style="margin-top:12px">\u8BC1\u636E\uFF08' + evidence.length + '\uFF09</h3><ul class="evidence">';
    for (var i=0;i<evidence.length;i++){
      var e = evidence[i] || {};
      var p = String(e.path == null ? "" : e.path);
      var loc = p + (e.lines ? ':' + String(e.lines) : '');
      var kind = String(e.kind || "");
      out += '<li><span class="ev-kind ev-' + esc(kind) + '">' + esc(kind) + '</span>' +
        '<code class="ev-path" title="' + esc(loc) + '">' + esc(loc) + '</code>' +
        '<button type="button" class="copy-evidence" data-copy="' + esc(loc) + '" title="\u590D\u5236\u8BC1\u636E\u8DEF\u5F84">\u590D\u5236</button></li>';
    }
    return out + '</ul>';
  }

  // \u5355\u4E2A\u5C0F\u7A97\u7684\u5185\u5BB9\u6E32\u67D3 + \u4E8B\u4EF6\u7ED1\u5B9A\uFF08\u591A\u7A97\u5171\u7528\uFF1B\u4E3B\u7A97\u590D\u7528 #inspector \u4FDD\u7559\u65E7 id \u4EE5\u4FBF\u517C\u5BB9\uFF09
  function renderWin(w){
    var doc = currentDoc();
    if (!doc) return;
    var kind = w.kind, id = w.targetId;
    var obj = kind === "element" ? byId(doc.elements, id) : byId(doc.relations, id);
    if (!obj){ closeWin(w); return; }
    var html = "";
    if (kind === "element"){
      html += '<h3>' + esc(obj.name) + '</h3><div class="meta">' + esc(obj.id) + ' \xB7 ' + esc(obj.kind) + '</div>';
      html += '<div class="kv"><b>\u804C\u8D23</b>' + esc(obj.summary) + '</div>';
      if (obj.tech) html += '<div class="kv"><b>\u6280\u672F</b>' + esc(obj.tech) + '</div>';
    } else {
      html += '<h3>' + esc(obj.kind) + '</h3><div class="meta">' + esc(obj.id) + ' \xB7 ' + esc(obj.from) + ' \u2192 ' + esc(obj.to) + '</div>';
      html += '<div class="kv"><b>\u8BED\u4E49</b>' + esc(obj.summary) + '</div>';
    }
    // \u5B9E\u73B0\u72B6\u6001\uFF08\u7F3A\u7701 implemented\uFF1B\u5173\u7CFB\u7F3A\u7701\u4E3A\u5F31\u7AEF\u7EE7\u627F\uFF09+ \u8BC1\u636E\u5217\u8868\uFF08\u4E0D\u753B\u8FDB SVG\uFF09
    html += implStatusRow(obj);
    html += renderEvidence(obj.evidence);
    if (editing) {
      html += '<div class="edit-box"><h3>\u7F16\u8F91\uFF08\u6682\u5B58\uFF09</h3>';
      if (kind === "element") {
        html += '<label>\u540D\u79F0</label><input id="e-name" data-field="e-name" value="' + esc(obj.name) + '">';
        html += '<label>\u804C\u8D23</label><textarea id="e-summary" data-field="e-summary">' + esc(obj.summary) + '</textarea>';
        html += '<label>\u6280\u672F</label><input id="e-tech" data-field="e-tech" value="' + esc(obj.tech || "") + '">';
        var pos = doc.positions && doc.positions[id] ? doc.positions[id] : [0, 0];
        html += '<div class="row"><div><label>X</label><input id="e-pin-x" data-field="e-pin-x" type="number" value="' + esc(pos[0]) + '"></div><div><label>Y</label><input id="e-pin-y" data-field="e-pin-y" type="number" value="' + esc(pos[1]) + '"></div></div>';
      } else {
        html += '<label>\u8BED\u4E49</label><textarea id="e-summary" data-field="e-summary">' + esc(obj.summary) + '</textarea>';
      }
      html += '<button id="edit-apply" data-field="edit-apply">\u6682\u5B58\u4FEE\u6539</button><p class="hint">\u5BFC\u51FA\u7F16\u8F91 JSON \u540E\u8FD0\u884C covenant edit \u9884\u89C8/\u5E94\u7528\u3002</p></div>';
    }
    var list = visibleAnnsForScope(doc, kind, id, w.segment);
    var wholeEdge = kind === "relation" && w.segment != null ? visibleAnnsForScope(doc, kind, id, null) : [];
    var scopeLabel = w.segment != null ? ' \xB7 \u672C\u6BB5' : '';
    html += '<h3 style="margin-top:12px">\u6279\u6CE8\uFF08' + list.length + scopeLabel + '\uFF09</h3>';
    if (!list.length) html += '<p class="hint">' + (w.segment != null ? '\u672C\u6BB5\u8FD8\u6CA1\u6709\u6279\u6CE8\u3002' : '\u8FD8\u6CA1\u6709\u6279\u6CE8\u3002') + '</p>';
    else html += '<ul class="anns">' + renderAnnItems(doc, list) + '</ul>';
    // \u6BB5\u7A97\uFF1A\u53EF\u6298\u53E0\u7684"\u6574\u6761\u8FB9\u6279\u6CE8"\uFF0C\u4FDD\u8BC1\u65E7\u6279\u6CE8\uFF08\u65E0 segment\uFF09\u53EF\u89C1/\u53EF\u64CD\u4F5C
    if (kind === "relation" && w.segment != null){
      html += '<div class="whole-edge-box">' +
        '<button type="button" class="whole-edge-toggle" aria-expanded="false">\u6574\u6761\u8FB9\u6279\u6CE8\uFF08' + wholeEdge.length + '\uFF09</button>' +
        '<div class="whole-edge-body" hidden>' +
        (wholeEdge.length ? '<ul class="anns">' + renderAnnItems(doc, wholeEdge) + '</ul>' : '<p class="hint">\u6574\u6761\u8FB9\u8FD8\u6CA1\u6709\u6279\u6CE8\u3002</p>') +
        '</div>' +
        '<div class="whole-edge-actions"><button type="button" class="open-edge-win">\u6253\u5F00\u6574\u6761\u8FB9\u7A97\u53E3</button></div>' +
        '</div>';
    }
    var trash = localFor(doc.docId).deleted;
    if (trash.length) {
      html += '<details class="trash"><summary>\u{1F5D1} \u56DE\u6536\u6876\uFF08' + trash.length + '\uFF09</summary><p class="hint">\u5DF2\u9690\u85CF\uFF1B\u5BFC\u51FA\u8865\u4E01\u4F1A\u751F\u6210 remove \u64CD\u4F5C\u3002\u70B9\u300C\u6062\u590D\u300D\u64A4\u56DE\u3002</p><ul class="anns">';
      for (var t = 0; t < trash.length; t++) {
        var ta = byId(doc.annotations, trash[t]);
        html += '<li><div class="ann-title">' + esc(ta ? ta.title : "\uFF08\u6587\u6863\u4E2D\u5DF2\u4E0D\u5B58\u5728\uFF09") + '</div><div class="hint">' + esc(trash[t]) + '</div><button class="trash-restore" data-id="' + esc(trash[t]) + '">\u6062\u590D</button></li>';
      }
      html += '</ul></details>';
    }
    var editTarget = null;
    for (var q = 0; q < list.length; q++) if (list[q].id === editingAnn) editTarget = list[q];
    for (var q2 = 0; q2 < wholeEdge.length && !editTarget; q2++) if (wholeEdge[q2].id === editingAnn) editTarget = wholeEdge[q2];
    if (editTarget) {
      var ea = editTarget;
      html += '<div class="form edit-form"><div class="edit-head"><h3>\u7F16\u8F91\u6279\u6CE8</h3><div class="edit-actions"><button class="ann-save" data-id="' + esc(ea.id) + '">\u4FDD\u5B58</button><button class="ann-cancel" data-id="' + esc(ea.id) + '" title="\u53D6\u6D88\u7F16\u8F91\uFF0C\u8FD4\u56DE\u65B0\u589E\u6279\u6CE8">\u2190 \u8FD4\u56DE</button></div></div>' +
        '<div class="row"><div><label>\u7C7B\u578B</label><select id="ae-type" data-field="ae-type">' + ["risk","question","todo","defect","smell","decision"].map(function(t){ return "<option" + (t === ea.type ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select></div>' +
        '<div><label>\u4E25\u91CD\u5EA6</label><select id="ae-sev" data-field="ae-sev">' + ["blocker","high","medium","low"].map(function(s2){ return "<option" + (s2 === ea.severity ? " selected" : "") + ">" + s2 + "</option>"; }).join("") + '</select></div></div>' +
        '<label>\u6807\u9898</label><input id="ae-title" data-field="ae-title" value="' + esc(ea.title) + '">' +
        '<label>\u6B63\u6587</label><textarea id="ae-body" data-field="ae-body">' + esc(ea.body || "") + '</textarea>' +
        '<label>\u7ED9 AI \u7684\u6307\u4EE4 ai_hint</label><textarea id="ae-hint" data-field="ae-hint">' + esc(ea.aiHint || "") + '</textarea>' +
        '</div>';
    } else {
      editingAnn = null;
      // \u6BB5\u7A97\uFF1A\u65B0\u5EFA\u9ED8\u8BA4\u843D\u5728\u672C\u6BB5\uFF0C\u53EF\u5207"\u6574\u6761\u8FB9"\uFF08target \u4E0D\u5E26 segment\uFF09
      var scopeRow = '';
      if (kind === "relation" && w.segment != null){
        scopeRow = '<div class="row"><div><label>\u6807\u6CE8\u8303\u56F4</label><select id="f-scope" data-field="f-scope">' +
          '<option value="segment"' + (w.formScope === "edge" ? "" : " selected") + '>\u672C\u6BB5\uFF08\u7B2C ' + (w.segment + 1) + ' \u6BB5\uFF09</option>' +
          '<option value="edge"' + (w.formScope === "edge" ? " selected" : "") + '>\u6574\u6761\u8FB9</option>' +
          '</select></div></div>';
      }
      // \u300C\u65B0\u589E\u6279\u6CE8\u300D\u6298\u53E0\uFF1A\u6807\u9898\u884C\u53F3\u4FA7 [\u4FDD\u5B58] [\u53D6\u6D88]\uFF08\u5C55\u5F00\u65F6\u53EF\u89C1\uFF09\uFF0C\u5E95\u90E8\u65E0\u63D0\u4EA4\u6309\u94AE
      html += '<div class="form ann-form">' +
        '<div class="ann-form-head">' +
        '<button type="button" class="ann-form-toggle" aria-expanded="' + (w.formOpen ? "true" : "false") + '"><span class="ann-form-chev">' + (w.formOpen ? "\u25BE" : "\u25B8") + '</span>\uFF0B \u65B0\u589E\u6279\u6CE8</button>' +
        '<div class="ann-form-actions"' + (w.formOpen ? "" : " hidden") + '>' +
        '<button id="f-submit" data-field="f-submit" class="f-submit-btn">\u4FDD\u5B58</button>' +
        '<button type="button" class="f-cancel-btn" data-field="f-cancel">\u53D6\u6D88</button>' +
        '</div></div>' +
        '<div class="ann-form-body"' + (w.formOpen ? "" : " hidden") + '>' +
        scopeRow +
        '<div class="row"><div><label>\u7C7B\u578B</label><select id="f-type" data-field="f-type"><option>risk</option><option>question</option><option>todo</option><option>defect</option><option>smell</option><option>decision</option></select></div>' +
        '<div><label>\u4E25\u91CD\u5EA6</label><select id="f-sev" data-field="f-sev"><option>high</option><option selected>medium</option><option>low</option><option>blocker</option></select></div></div>' +
        '<label>\u6807\u9898\uFF08\u4E00\u53E5\u8BDD\u7ED3\u8BBA\uFF09</label><input id="f-title" data-field="f-title" placeholder="\u4F8B\u5982\uFF1A\u8FD9\u91CC\u7F3A\u5C11\u964D\u7EA7\u8DEF\u5F84">' +
        '<label>\u6B63\u6587\uFF08\u8BC1\u636E\u4E0E\u80CC\u666F\uFF09</label><textarea id="f-body" data-field="f-body"></textarea>' +
        '<label>\u7ED9 AI \u7684\u6307\u4EE4 ai_hint\uFF08\u7948\u4F7F\u53E5\uFF0C\u53EF\u7559\u7A7A\uFF09</label><textarea id="f-hint" data-field="f-hint" placeholder="\u4F8B\u5982\uFF1A\u4F18\u5148\u6539\u4E3A\u5F02\u6B65\uFF1B\u7981\u6B62\u4E24\u9636\u6BB5\u63D0\u4EA4"></textarea>' +
        '</div></div>';
        '</div></div>';
    }
    var headHint = (kind === "element" ? "\u5143\u7D20" : "\u5173\u7CFB") + ' \xB7 ' + esc(id) +
      (w.segment != null ? ' \xB7 \u6BB5 ' + (w.segment + 1) + '/' + segCount(doc, id) : '');
    var verified = !!localFor(doc.docId).checked[id];
    var connectBtnHtml = kind === "element" ? '<button class="connect-top-btn" data-id="' + esc(id) + '" title="\u8FDE\u7EBF\uFF1A\u521B\u5EFA\u5230\u76EE\u6807\u5143\u7D20\u7684\u5173\u7CFB">\u21D2</button>' : '';
    var head = '<div class="insp-head" id="insp-drag"><span class="grip" aria-hidden="true" title="\u6309\u4F4F\u62D6\u52A8\u7A97\u53E3"></span><button class="pin-btn" id="insp-pin" aria-pressed="false" title="\u9489\u4F4F\uFF1A\u70B9\u51FB\u522B\u5904\u4E0D\u5173\u95ED">\u{1F4CC}</button><span class="win-dot" style="background:' + w.color + '"></span><span class="hint">' + headHint + '</span><span class="insp-actions">' + connectBtnHtml + '<button class="verify-top-btn' + (verified ? " on" : "") + '" data-id="' + esc(id) + '" data-kind="' + esc(kind) + '" title="\u6838\u9A8C\u901A\u8FC7\uFF1A\u56FE\u4E0A\u663E\u793A \u2713 \u5FBD\u7AE0">' + (verified ? "\u2713" : "\u2713") + '</button><button class="copy-btn" id="insp-copy" title="\u590D\u5236\u8BE5\u5BF9\u8C61\u7684\u8BED\u4E49\u4E0E\u6279\u6CE8 JSON">\u590D\u5236</button><button class="insp-close" id="insp-close" title="\u5173\u95ED">\xD7</button></span></div>';
    w.el.innerHTML = head + '<div class="insp-body">' + html + '</div>';
    refreshCheckedBadges(doc);
    w.el.hidden = false;
    if (w.el !== primaryEl) stripIds(w.el);
    bindWin(w);
    paintWin(w);
    if (editingAnn) {
      var ef = w.el.querySelector(".edit-form");
      if (ef && ef.scrollIntoView) ef.scrollIntoView({ block: "nearest" });
    }
    syncHighlights();
    updateGuides();
  }

  function bindWin(w){
    var el = w.el;
    var kind = w.kind, id = w.targetId;
    var head = el.querySelector(".insp-head");
    var closeBtn = el.querySelector(".insp-close");
    if (closeBtn) closeBtn.addEventListener("click", function(ev){ ev.stopPropagation(); closeWin(w); });
    var copyBtn = el.querySelector(".copy-btn");
    if (copyBtn) copyBtn.addEventListener("click", function(ev){ ev.stopPropagation(); copySelection(kind, id, w.segment); });
    // \u8BC1\u636E\u8DEF\u5F84\u590D\u5236\uFF08\u590D\u7528 fallbackCopy\uFF1B\u4E0D\u505A file:// \u8DF3\u8F6C\uFF09
    var evBtns = el.querySelectorAll(".copy-evidence");
    for (var evi = 0; evi < evBtns.length; evi++){
      (function(btn){
        btn.addEventListener("click", function(ev){
          ev.stopPropagation();
          var text = btn.getAttribute("data-copy") || "";
          fallbackCopy(text, function(ok){ showToast(ok ? "\u5DF2\u590D\u5236\u8DEF\u5F84" : "\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u8DEF\u5F84"); });
        });
      })(evBtns[evi]);
    }
    var pinBtn = el.querySelector(".pin-btn");
    if (pinBtn) {
      function paintPin(){
        pinBtn.className = w.pinned ? "pin-btn on" : "pin-btn";
        pinBtn.setAttribute("aria-pressed", w.pinned ? "true" : "false");
        pinBtn.title = w.pinned ? "\u5DF2\u9489\u4F4F\uFF1A\u70B9\u51FB\u522B\u5904\u4E5F\u4E0D\u5173\u95ED\uFF08\u518D\u70B9\u53D6\u6D88\uFF09" : "\u9489\u4F4F\uFF1A\u70B9\u51FB\u522B\u5904\u4E0D\u5173\u95ED";
      }
      paintPin();
      pinBtn.addEventListener("click", function(ev){
        ev.stopPropagation();
        w.pinned = !w.pinned;
        if (w.pinned){ w.state = "clicked"; clearTimeout(w.closeTimer); }
        paintPin();
        showToast(w.pinned ? "\u5DF2\u9489\u4F4F\uFF1A\u70B9\u51FB\u522B\u5904\u4E0D\u5173\u95ED" : "\u5DF2\u53D6\u6D88\u9489\u4F4F\uFF1A\u70B9\u51FB\u522B\u5904\u4F1A\u5173\u95ED");
      });
    }
    var toggle = el.querySelector(".ann-form-toggle");
    if (toggle) toggle.addEventListener("click", function(ev){
      ev.stopPropagation();
      w.formOpen = !w.formOpen;
      var body = el.querySelector(".ann-form-body");
      if (body) body.hidden = !w.formOpen;
      var actions = el.querySelector(".ann-form-actions");
      if (actions) actions.hidden = !w.formOpen;
      toggle.setAttribute("aria-expanded", w.formOpen ? "true" : "false");
      var chev = toggle.querySelector(".ann-form-chev");
      if (chev) chev.textContent = w.formOpen ? "\u25BE" : "\u25B8";
      updateGuides();
    });
    var cancelBtn = el.querySelector(".f-cancel-btn");
    if (cancelBtn) cancelBtn.addEventListener("click", function(ev){
      ev.stopPropagation();
      w.formOpen = false;
      var body = el.querySelector(".ann-form-body");
      if (body) body.hidden = true;
      var actions = el.querySelector(".ann-form-actions");
      if (actions) actions.hidden = true;
      var tg = el.querySelector(".ann-form-toggle");
      if (tg) { tg.setAttribute("aria-expanded", "false"); var ch = tg.querySelector(".ann-form-chev"); if (ch) ch.textContent = "\u25B8"; }
    });
    if (head) {
      head.addEventListener("pointerdown", function(ev){
        if (!ev.target || !ev.target.closest || ev.target.closest("button")) return;
        ev.preventDefault();
        // \u5FC5\u987B\u963B\u6B62\u5192\u6CE1\uFF1A\u5426\u5219 pointerdown \u4F1A\u4F20\u5230\u753B\u5E03 \u2192 \u89E6\u53D1\u753B\u5E03\u5E73\u79FB/\u70B9\u51FB\u6E05\u9664\u9009\u62E9
        ev.stopPropagation();
        if (ev.button !== 0) return;
        activateWin(w);
        draggingWin = true;
        var parent = el.offsetParent || document.body;
        var px = function(v){ var n = parseFloat(v); return isFinite(n) ? n : 0; };
        var drag = {
          sx: ev.clientX,
          sy: ev.clientY,
          l: px(el.style.left) || el.offsetLeft,
          t: px(el.style.top) || el.offsetTop,
          moved: false,
        };
        function move(e2){
          var dx = e2.clientX - drag.sx, dy = e2.clientY - drag.sy;
          if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
          if (!drag.moved) return;
          // \u5141\u8BB8\u62D6\u51FA\u5BB9\u5668\u8FB9\u754C\uFF08\u4E0D\u94B3\u5236\uFF09\uFF0C\u7528\u6237\u53EF\u901A\u8FC7\u6EDA\u52A8/\u7F29\u653E\u627E\u56DE\u7A97\u53E3
          el.style.left = (drag.l + dx) + "px";
          el.style.top = (drag.t + dy) + "px";
          updateGuides();
        }
        function up(){ draggingWin = false; pointerSuppressedUntil = Date.now() + SUPPRESS_AFTER_DRAG_MS; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); }
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      });
    }
    // \u7A97\u53E3\u6839\u5143\u7D20\u7684 pointerdown/enter/leave \u7531 ensureWinElListeners \u4E00\u6B21\u6027\u5B89\u88C5\uFF08\u89C1\u4E0A\uFF09\uFF0C
    // \u8FD9\u91CC\u53EA\u6309\u5F53\u524D\u7A97\u53E3\u72B6\u6001\u5237\u65B0\u5185\u5BB9\uFF1B\u4E0D\u8981\u518D\u5F80 el \u4E0A\u7ED1\u76D1\u542C\uFF08\u4F1A\u7D2F\u79EF\u65E7\u95ED\u5305 \u2192 \u5E7D\u7075\u7A97\uFF09\u3002
    // \u6BB5\u7A97\uFF1A\u6298\u53E0"\u6574\u6761\u8FB9\u6279\u6CE8" + \u6253\u5F00\u6574\u6761\u8FB9\u7A97\u53E3
    var wholeToggle = el.querySelector(".whole-edge-toggle");
    if (wholeToggle) wholeToggle.addEventListener("click", function(ev){
      ev.stopPropagation();
      var body = el.querySelector(".whole-edge-body");
      var open = body ? body.hidden : false;
      if (body) body.hidden = !open;
      wholeToggle.setAttribute("aria-expanded", open ? "true" : "false");
      updateGuides();
    });
    var openEdgeBtn = el.querySelector(".open-edge-win");
    if (openEdgeBtn) openEdgeBtn.addEventListener("click", function(ev){
      ev.stopPropagation();
      openWindow("relation", id, "clicked", { x: ev.clientX, y: ev.clientY }, null);
    });
    // \u65B0\u5EFA\u6279\u6CE8\u7684\u6807\u6CE8\u8303\u56F4\uFF08\u672C\u6BB5 / \u6574\u6761\u8FB9\uFF09
    var scopeSel = fieldOf(w, "f-scope");
    if (scopeSel) scopeSel.addEventListener("change", function(){ w.formScope = String(scopeSel.value); });
    var editBtns = el.querySelectorAll(".edit-ann");
    for (var ei = 0; ei < editBtns.length; ei++){
      (function(btn){ btn.addEventListener("click", function(ev){ ev.stopPropagation(); editingAnn = btn.getAttribute("data-id"); w.formOpen = false; renderWin(w); }); })(editBtns[ei]);
    }
    var saveBtns = el.querySelectorAll(".ann-save");
    for (var si2 = 0; si2 < saveBtns.length; si2++){
      (function(btn){ btn.addEventListener("click", function(ev){ ev.stopPropagation(); saveAnnEdit(btn.getAttribute("data-id"), w); }); })(saveBtns[si2]);
    }
    var cancelBtns = el.querySelectorAll(".ann-cancel");
    for (var ci = 0; ci < cancelBtns.length; ci++){
      (function(btn){ btn.addEventListener("click", function(ev){ ev.stopPropagation(); editingAnn = null; renderWin(w); }); })(cancelBtns[ci]);
    }
    var delBtns = el.querySelectorAll(".del-ann");
    for (var di = 0; di < delBtns.length; di++){
      (function(btn){ btn.addEventListener("click", function(ev){ ev.stopPropagation(); deleteAnn(btn.getAttribute("data-id")); }); })(delBtns[di]);
    }
    var resBtns = el.querySelectorAll(".trash-restore");
    for (var ri = 0; ri < resBtns.length; ri++){
      (function(btn){ btn.addEventListener("click", function(ev){ ev.stopPropagation(); restoreAnn(btn.getAttribute("data-id")); }); })(resBtns[ri]);
    }
    if (editing) {
      var applyBtn = fieldOf(w, "edit-apply");
      if (applyBtn) applyBtn.addEventListener("click", function(){ applyEditUi(kind, id, w); });
    }
    // \u2713 \u6838\u9A8C\u6309\u94AE\uFF08\u9876\u680F\u7D27\u51D1\u6837\u5F0F\uFF1A\u53EA\u5207 on \u7C7B\uFF0C\u6587\u5B57\u4FDD\u6301 "\u2713"\uFF09
    var verifyBtns = el.querySelectorAll(".verify-top-btn");
    for (var vi = 0; vi < verifyBtns.length; vi++){
      (function(vb){
        vb.addEventListener("click", function(ev){
          ev.stopPropagation();
          // \u6CE8\u610F\uFF1AbindWin \u4F5C\u7528\u57DF\u91CC\u6CA1\u6709 doc \u53D8\u91CF\u3002\u6B64\u524D\u8FD9\u91CC\u5199 doc.docId\uFF0C
          // \u70B9\u51FB\u77AC\u95F4\u629B ReferenceError \u5E76\u88AB\u6D4F\u89C8\u5668\u541E\u6389 \u2192 \u6309\u94AE"\u70B9\u4E86\u6CA1\u53CD\u5E94"\u3002
          var vdoc = currentDoc();
          if (!vdoc) return;
          var vid = vb.getAttribute("data-id");
          if (!vid) return;
          var ll = localFor(vdoc.docId);
          if (ll.checked[vid]) { delete ll.checked[vid]; } else { ll.checked[vid] = true; }
          save();
          vb.classList.toggle("on", !!ll.checked[vid]);
          vb.textContent = "\u2713";
          refreshCheckedBadges(vdoc);
        });
      })(verifyBtns[vi]);
    }
    var connectBtns = el.querySelectorAll(".connect-top-btn");
    for (var ci = 0; ci < connectBtns.length; ci++){
      (function(cb){
        cb.addEventListener("click", function(ev){
          ev.stopPropagation();
          var cid = cb.getAttribute("data-id");
          if (!cid) return;
          startConnecting(cid);
        });
      })(connectBtns[ci]);
    }
    var fSubmit = fieldOf(w, "f-submit");
    if (fSubmit) fSubmit.addEventListener("click", function(){ submit(w); });
    var acts = el.querySelectorAll(".acts button");
    for (var j=0;j<acts.length;j++){
      (function(btn){
        if (!btn.getAttribute("data-act")) return; // \u7F16\u8F91\u8868\u5355\u7684\u6309\u94AE\u4E0D\u8D70\u72B6\u6001\u6D41\u8F6C
        btn.addEventListener("click", function(){
          setStatus(btn.getAttribute("data-id"), btn.getAttribute("data-act"), w);
        });
      })(acts[j]);
    }
  }

  function submit(w){
    var doc = currentDoc();
    if (!doc || !w) return;
    var title = fieldVal(w, "f-title").trim();
    if (!title) { alert("\u6807\u9898\u5FC5\u586B"); return; }
    // \u6BB5\u7A97\u9ED8\u8BA4\u6807\u6CE8\u672C\u6BB5\uFF1B\u7528\u6237\u53EF\u5207"\u6574\u6761\u8FB9"\uFF08target \u4E0D\u5E26 segment\uFF09
    var target = { kind: w.kind, id: w.targetId };
    if (w.kind === "relation" && w.segment != null){
      var scopeEl = fieldOf(w, "f-scope");
      var scope = scopeEl ? String(scopeEl.value) : (w.formScope || "segment");
      w.formScope = scope;
      if (scope !== "edge") target.segment = w.segment;
    }
    var ann = {
      id: newId(),
      target: target,
      type: fieldVal(w, "f-type"),
      severity: fieldVal(w, "f-sev"),
      title: title,
      body: fieldVal(w, "f-body").trim(),
      status: "open",
      author: "human:you",
      created: nowISO(),
      aiHint: fieldVal(w, "f-hint").trim()
    };
    localFor(doc.docId).add.push(ann);
    w.formOpen = false; // \u63D0\u4EA4\u540E\u56DE\u5230\u9ED8\u8BA4\u6298\u53E0
    save();
    drawBadges(doc);
    updateHeader();
    renderWin(w);
  }

  function buildPatchFor(doc){
    if (!doc) return null;
    var l = localFor(doc.docId);
    var ops = [];
    for (var i=0;i<l.add.length;i++){
      var a = effAnn(doc, l.add[i]);
      ops.push({ op: "add", path: "/annotations/-", value: {
        id: a.id, target: a.target, type: a.type, severity: a.severity,
        title: a.title, body: a.body, status: a.status, author: a.author,
        created: a.created, ai_hint: a.aiHint || undefined
      }});
    }
    for (var id2 in l.status){
      if (!Object.prototype.hasOwnProperty.call(l.status, id2)) continue;
      if (l.deleted.indexOf(id2) >= 0) continue;
      ops.push({ op: "replace", path: "/annotations/" + id2 + "/status", value: l.status[id2] });
    }
    for (var eid in l.edited){
    if (!Object.prototype.hasOwnProperty.call(l.edited, eid)) continue;
    if (l.deleted.indexOf(eid) >= 0) continue;
    var isLocalAdd = false;
    for (var ai = 0; ai < l.add.length; ai++) if (l.add[ai].id === eid) isLocalAdd = true;
    if (isLocalAdd) continue;
    var orig = byId(doc.annotations, eid);
    if (!orig) continue;
    var merge = effAnn(doc, orig);
    ops.push({ op: "replace", path: "/annotations/" + eid, value: {
      id: merge.id, target: merge.target, type: merge.type, severity: merge.severity,
      title: merge.title, body: merge.body, status: effStatus(doc, merge), author: merge.author,
      created: merge.created, ai_hint: merge.aiHint || undefined
    }});
  }
  for (var d2 = 0; d2 < l.deleted.length; d2++){
      ops.push({ op: "remove", path: "/annotations/" + l.deleted[d2], value: null });
    }
    var pushed = pushPendingElementOps(doc, ops) + pushPendingRelationOps(doc, ops);
    if (!ops.length && !pushed) return null;
    for (var cid in l.checked) {
      if (!Object.prototype.hasOwnProperty.call(l.checked, cid) || isPendingElementRemove(doc, cid)) continue;
      var cel = byId(doc.elements, cid);
      if (!cel) continue;
      var newProps = Object.assign({}, cel.props || {}, { user_verified: true });
      ops.push({ op: "replace", path: "/elements/" + cid, value: Object.assign({}, cel, { props: newProps }) });
    }
    var patch = { covenant: "0.1", doc: doc.docId, base_rev: doc.rev, intent: "\u4EBA\u5DE5\u5BA1\u67E5\uFF08HTML \u5BFC\u51FA\uFF1A\u6279\u6CE8 / \u72B6\u6001\u6D41\u8F6C / \u5143\u7D20\u6838\u9A8C / \u5143\u7D20\u589E\u5220\uFF09", ops: ops };
    return patch;
  }

  function buildAnnotationPatch(){ return buildPatchFor(currentDoc()); }

  /** \u5BFC\u51FA\u5168\u90E8\u6587\u6863\u7684\u6539\u52A8\uFF08\u5355\u6587\u4EF6 bundle\uFF0C\u4F9B covenant apply \u6279\u91CF\u843D\u76D8\uFF09 */
  function exportAllPatches(){
    var all = [];
    for (var di = 0; di < DATA.docs.length; di++) {
      var p = buildPatchFor(DATA.docs[di]);
      if (p) all.push(p);
    }
    if (!all.length) { alert("\u6240\u6709\u6587\u6863\u90FD\u6CA1\u6709\u6539\u52A8\u53EF\u5BFC\u51FA"); return; }
    var bundle = { covenant: "0.1", patches: all };
    var blob = new Blob([JSON.stringify(bundle, null, 2)], {type: "application/json"});
    var url = URL.createObjectURL(blob);
    var a3 = document.createElement("a");
    a3.href = url; a3.download = "covenant-all.patches.json";
    document.body.appendChild(a3); a3.click(); document.body.removeChild(a3);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
    showToast("\u5DF2\u5BFC\u51FA " + all.length + " \u4E2A\u6587\u6863\u7684\u8865\u4E01");
  }

  function exportPatch(){
    var doc = currentDoc();
    if (!doc) return;
    var patch = buildAnnotationPatch();
    if (!patch) { alert("\u6CA1\u6709\u6539\u52A8\u53EF\u5BFC\u51FA"); return; }
    var blob = new Blob([JSON.stringify(patch, null, 2)], {type: "application/json"});
    var url = URL.createObjectURL(blob);
    var a2 = document.createElement("a");
    a2.href = url; a2.download = doc.docId.replace(/\\//g, "-") + ".patch.json";
    document.body.appendChild(a2); a2.click(); document.body.removeChild(a2);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
  }

  /**
   * \u5199\u56DE\uFF1A\u5148\u53D6\u670D\u52A1\u7AEF\u771F\u5B9E rev \u5E76 rebase\uFF0C\u518D POST\u3002
   * \u4E3A\u4EC0\u4E48\u5FC5\u987B rebase\uFF1A\u9875\u9762\u91CC\u7684 doc.rev \u662F\u6784\u5EFA\u65F6\u51BB\u7ED3\u7684\uFF1B\u670D\u52A1\u7AEF\u6BCF\u6B21\u5199\u56DE rev+1\uFF0C
   * \u82E5\u4E0D rebase\uFF0C\u7B2C\u4E8C\u6B21\u5199\u56DE\u5FC5\u7136\u88AB gate \u4EE5 patch/base-rev \u62D2\u7EDD\u3002
   */
  function serverSaveAnnotations(){
    var patch = buildAnnotationPatch();
    if (!patch) { showToast("\u6CA1\u6709\u6539\u52A8\u53EF\u5199\u56DE"); return; }
    var cfg = window.__CVN_EDIT__;
    if (!cfg || !cfg.patchEndpoint) { showToast("\u8BF7\u7528 pnpm edit:serve \u6253\u5F00\u9875\u9762\u540E\u518D\u5199\u56DE"); return; }
    var docId = patch.doc;
    var headers = { "content-type": "application/json", "x-covenant-token": cfg.token };
    var revUrl = "/api/rev?doc=" + encodeURIComponent(docId);

    function post(){
      return fetch(cfg.patchEndpoint, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ patch: patch, actor: "human:you" }),
      }).then(function(r){
        return r.json().then(function(j){ return { status: r.status, body: j }; });
      });
    }

    fetch(revUrl, { headers: headers })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(revBody){
        // \u53D6\u4E0D\u5230\u5C31\u6309\u539F rev \u8BD5\uFF08\u65E7 serve \u65E0 /api/rev \u65F6\u4FDD\u6301\u517C\u5BB9\uFF09
        if (revBody && revBody.ok && typeof revBody.rev === "number") {
          if (revBody.rev !== patch.base_rev) {
            patch.base_rev = revBody.rev;  // rebase
            var d0 = docByAny(docId);
            if (d0) d0.rev = revBody.rev;  // \u540C\u6B65\u672C\u5730\uFF0C\u4F9B\u540E\u7EED\u5BFC\u51FA
          }
        }
        return post();
      })
      .then(function(x){
        if (!x.body || !x.body.ok) {
          var msg = (x.body && x.body.message) ? x.body.message : "\u5199\u56DE\u5931\u8D25";
          var codes = [];
          if (x.body && x.body.findings) for (var i = 0; i < x.body.findings.length; i++) codes.push(x.body.findings[i].code);
          showToast(msg + (codes.length ? "\uFF1A" + codes.join(", ") : ""));
          return;
        }
        // \u6210\u529F\u540E\u628A\u65B0 rev \u5199\u56DE\u5185\u5B58\u4E2D\u7684 doc\uFF0C\u4E0B\u4E00\u6B21\u5199\u56DE/\u5BFC\u51FA\u624D\u4E0D\u4F1A\u7528\u65E7 rev
        var d = docByAny(docId);
        if (d && typeof x.body.rev === "number") d.rev = x.body.rev;
        if (d) {
          delete local[docId]; save();
          drawBadges(d); updateHeader();
          renderSelected();
        }
        showToast("\u5DF2\u5199\u56DE .cvn.yaml\uFF08rev " + x.body.rev + "\uFF09");
      })
      .catch(function(){ showToast("\u5199\u56DE\u8BF7\u6C42\u5931\u8D25\uFF1A\u8BF7\u786E\u8BA4 edit:serve \u4ECD\u5728\u8FD0\u884C"); });
  }

  function resetLocal(){
    if (!confirm("\u6E05\u7A7A\u672C\u6D4F\u89C8\u5668\u91CC\u7684\u672A\u5BFC\u51FA\u6279\u6CE8\uFF1F")) return;
    var doc = currentDoc();
    if (doc) { delete local[doc.docId]; save(); drawBadges(doc); updateHeader(); renderInspector(null, null); }
  }

  var btns = document.querySelectorAll("#views button");
  for (var i=0;i<btns.length;i++){
    (function(b){ b.addEventListener("click", function(){ switchDoc(b.getAttribute("data-doc")); }); })(btns[i]);
  }
  var shapes = document.querySelectorAll(".node, .edge");
  for (var k=0;k<shapes.length;k++){
    (function(el){
      var isEdge = el.classList.contains("edge");
      function kindOf(){ return el.getAttribute("data-kind") || (el.classList.contains("node") ? "element" : "relation"); }
      function idOf(){ return el.getAttribute("data-id") || ""; }
      // \u6307\u9488\u4ECE\u5143\u7D20/\u7A97\u53E3\u79FB\u5165\u7A97\u53E3\u6216\u56DE\u5230\u951A\u5B9A\u5BF9\u8C61\u65F6\u4E0D\u7B97"\u79FB\u5F00"\uFF08\u9632 hover \u7A97\u8FB9\u754C\u632F\u8361\u95EA\u70C1\uFF09
      function movedIntoWindow(rt){ return rt && rt.closest && rt.closest(".cvn-win"); }
      el.addEventListener("click", function(ev){
        ev.stopPropagation();
        if (moved) { moved = false; return; }
        if (pointerSuppressed()) return;
        // \u8FDE\u7EBF\u6A21\u5F0F\uFF1A\u70B9\u5230\u7684\u5143\u7D20\u662F\u76EE\u6807 \u2192 \u8FDB\u5173\u7CFB\u8868\u5355\uFF1B\u70B9\u5230\u7684\u4E0D\u662F\u5143\u7D20\uFF08\u7A97\u53E3\u7B49\uFF09\u2192 \u4EA4\u7531\u5404\u81EA\u5904\u7406\u5668
        if (connectingFrom && kindOf() === "element") { completeConnecting(ev); return; }
        // \u6BB5\u70ED\u533A\uFF08.seg-hit\uFF09\u81EA\u5DF1 stopPropagation \u5904\u7406\uFF1B\u547D\u4E2D\u5219\u6574\u8FB9 handler \u4E0D\u91CD\u590D\u5F00\u7A97
        var segEl = ev.target && ev.target.closest ? ev.target.closest("[data-seg]") : null;
        if (segEl) return;
        var kind = kindOf(), id = idOf();
        if (!id) return;
        // \u70B9\u51FB\u53E6\u4E00\u4E2A\u5BF9\u8C61\uFF1A\u4FDD\u7559\u5DF2\u6709\u70B9\u51FB\u7A97\uFF0C\u76F4\u63A5\u518D\u5F00\u4E00\u4E2A\u65B0\u7A97\uFF08\u591A\u7A97\u5E76\u5B58\uFF09\uFF1B
        // \u53EA\u6709\u70B9\u7A7A\u767D\u753B\u5E03\u624D\u5173\u95ED\u6240\u6709\u672A\u9489\u4F4F\u7684\u7A97\uFF08\u89C1 clearSelection\uFF09\u3002
        closeOtherHoverWins(kind, id, null);
        openWindow(kind, id, "clicked", { x: ev.clientX, y: ev.clientY });
      });
      // \u60AC\u505C \u2192 \u9884\u89C8\u7A97 + \u540C\u8272\u9AD8\u4EAE\uFF1B\u79FB\u5F00\uFF08\u975E\u70B9\u51FB/\u975E\u9489\u4F4F\uFF09\u2192 \u5EF6\u65F6\u5173\u95ED\u3002
      // \u6709\u6BB5\u70ED\u533A\u7684\u8FB9\u7531\u5404 .seg-hit \u81EA\u5DF1\u5904\u7406\u60AC\u505C\uFF0C\u6574\u8FB9 hover \u4E0D\u518D\u4ECB\u5165\u3002
      el.addEventListener("pointerenter", function(ev){
        if (pointerSuppressed()) return;
        if (isEdge && el.querySelector(".seg-hit")) return;
        var kind = kindOf(), id = idOf();
        if (!id) return;
        closeOtherHoverWins(kind, id, null);
        var w = findWin(kind, id, null);
        if (w){ clearTimeout(w.closeTimer); return; }
        openWindow(kind, id, "hover", { x: ev.clientX, y: ev.clientY });
      });
      el.addEventListener("pointerleave", function(ev){
        if (pointerSuppressed()) return;
        if (isEdge && el.querySelector(".seg-hit")) return;
        if (movedIntoWindow(ev.relatedTarget)) return;
        var w = findWin(kindOf(), idOf(), null);
        if (w) scheduleHoverClose(w);
      });
    })(shapes[k]);
  }
  var wrap = document.getElementById("stage-wrap");
  var stage = document.getElementById("stage");

  // \u672A\u9489\u4F4F\u65F6\uFF1A\u70B9\u753B\u5E03\u7A7A\u767D\u3001\u753B\u5E03\u5916\u7A7A\u767D\u3001\u5DE5\u5177\u6761\u4E4B\u5916\u7684\u533A\u57DF\u90FD\u5E94\u5173\u95ED\u5C0F\u7A97\u3002
  // \u547D\u4E2D\u8282\u70B9/\u8FDE\u7EBF\u7531\u5B83\u4EEC\u81EA\u5DF1\u7684 click \u5904\u7406\uFF08\u4F1A stopPropagation\uFF09\uFF0C\u6B64\u5904\u4E0D\u5E72\u9884\u3002
  document.addEventListener("click", function(ev){
    if (pointerSuppressed()) return;
    // \u8FDE\u7EBF\u6A21\u5F0F\u4E0B\u70B9\u7A7A\u767D = \u53D6\u6D88\u8FDE\u7EBF\uFF08\u8282\u70B9\u70B9\u51FB\u6709\u81EA\u5DF1\u7684\u5904\u7406\u5668\uFF0C\u4E0D\u4F1A\u5230\u8FD9\u91CC\uFF09
    if (connectingFrom) { cancelConnecting(); showToast("\u5DF2\u53D6\u6D88\u8FDE\u7EBF"); return; }
    var t = ev.target;
    if (!t || !t.closest || !t.isConnected) return;
    if (t.closest(".cvn-win, #toast, header, #views")) return;
    if (t.closest("a[download]")) return; // \u5BFC\u51FA\u7528\u7684\u9690\u85CF\u4E0B\u8F7D\u94FE\u63A5\uFF0C\u4E0D\u5E94\u89E6\u53D1\u5173\u95ED
    if (t.closest(".node, .edge")) return;
    clearSelection();
  });
  var zoomLabel = document.getElementById("zoom-label");
  var tx = 0, ty = 0, scale = 1;
  var dragging = false, moved = false, captured = false, activePointerId = null;
  var startX = 0, startY = 0, startTx = 0, startTy = 0, userZoomed = false;

  function clamp(v, lo, hi){ return v < lo ? lo : v > hi ? hi : v; }
  function applyTransform(){
    if (!stage) return;
    stage.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    if (zoomLabel) zoomLabel.textContent = Math.round(scale * 100) + "%";
    updateGuides(); // \u7F29\u653E/\u5E73\u79FB\u65F6\u5F15\u5BFC\u7EBF\u5B9E\u65F6\u8DDF\u968F
  }
  function activeSvg(){
    var docs = document.querySelectorAll(".doc");
    for (var i=0;i<docs.length;i++) if (!docs[i].hidden) return docs[i].querySelector("svg");
    return null;
  }
  function fitView(){
    if (!wrap) return;
    var svg = activeSvg();
    if (!svg) return;
    var sw = 0, sh = 0;
    if (svg.viewBox && svg.viewBox.baseVal){ sw = svg.viewBox.baseVal.width; sh = svg.viewBox.baseVal.height; }
    if (!sw || !sh){ var box = svg.getBoundingClientRect(); sw = box.width; sh = box.height; }
    if (!sw || !sh){ tx = 0; ty = 0; scale = 1; applyTransform(); return; }
    var w = wrap.clientWidth, h = wrap.clientHeight;
    var k = Math.min((w - 56) / sw, (h - 56) / sh, 1.25);
    if (!(k > 0)) k = 1;
    scale = k; tx = (w - sw * scale) / 2; ty = (h - sh * scale) / 2; userZoomed = false; applyTransform();
  }
  function zoomAt(cx, cy, factor){
    if (!wrap) return;
    var rect = wrap.getBoundingClientRect();
    var px = cx - rect.left, py = cy - rect.top;
    var nx = (px - tx) / scale, ny = (py - ty) / scale;
    scale = clamp(scale * factor, 0.15, 4);
    tx = px - nx * scale; ty = py - ny * scale; userZoomed = true; applyTransform();
  }
  function clearSelection(){
    // \u70B9\u7A7A\u767D / Esc\uFF1A\u5173\u95ED\u6240\u6709\u672A\u9489\u4F4F\u7684\u5C0F\u7A97\uFF1B\u{1F4CC} \u9489\u4F4F\u7684\u7A97\u4FDD\u6301\u4E0D\u52A8
    closeUnpinned();
  }

  function selectionPayload(kind, id, segment){
    var doc = currentDoc();
    if (!doc) return null;
    var seg = segment == null ? null : segment;
    var obj = kind === "element" ? byId(doc.elements, id) : byId(doc.relations, id);
    var anns = annsForScope(doc, kind, id, seg).filter(function(a){ return !isAnnDeleted(doc, a.id); }).map(function(a){ return effAnn(doc, a); }).map(function(a){
      return {
        id: a.id, type: a.type, severity: a.severity, title: a.title,
        body: a.body, status: effStatus(doc, a), author: a.author, aiHint: a.aiHint || undefined
      };
    });
    var target = { kind: kind, id: id };
    if (kind === "relation" && seg != null) target.segment = seg;
    return { doc: doc.docId, rev: doc.rev, target: target, object: obj, annotations: anns };
  }
  function showToast(msg){
    var tip = document.getElementById("toast");
    if (!tip) { tip = document.createElement("div"); tip.id = "toast"; document.body.appendChild(tip); }
    tip.textContent = msg; tip.className = "show";
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function(){ tip.className = ""; }, 1600);
  }
  function fallbackCopy(text, done){
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta); done(ok);
    } catch (e) { done(false); }
  }
  function copySelection(kind, id, segment){
    var payload = selectionPayload(kind, id, segment);
    if (!payload) return;
    var text = JSON.stringify(payload, null, 2);
    function done(ok){ showToast(ok ? "\u5DF2\u590D\u5236\u9009\u4E2D\u5BF9\u8C61 JSON" : "\u590D\u5236\u5931\u8D25\uFF1A\u6D4F\u89C8\u5668\u4E0D\u5141\u8BB8\u526A\u8D34\u677F\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function updateEditPending(){
    var n = Object.keys(currentEditOps()).length;
    var el = document.getElementById("edit-pending");
    if (el) { el.textContent = "\u6682\u5B58\u4FEE\u6539 " + n; el.hidden = !editing || n === 0; }
    var ex = document.getElementById("btn-edit-export");
    if (ex) ex.hidden = !editing || n === 0;
    var sb = document.getElementById("btn-edit-save");
    if (sb) sb.hidden = !(editing && window.__CVN_EDIT__);
  }
  function setEditOp(path, value){
    currentEditOps()[path] = { op: "set", path: path, value: value };
    updateEditPending();
  }
  function toggleEdit(){
    editing = !editing;
    document.body.classList.toggle("editing", editing);
    var b = document.getElementById("btn-edit");
    if (b) b.textContent = editing ? "\u9000\u51FA\u7F16\u8F91" : "\u7F16\u8F91";
    updateEditPending();
    // \u6240\u6709\u6253\u5F00\u7684\u5C0F\u7A97\u4E00\u8D77\u5207\u6362\u5230/\u9000\u51FA\u7F16\u8F91\u6001
    for (var i=0;i<wins.length;i++) renderWin(wins[i]);
    showToast(editing ? "\u7F16\u8F91\u6A21\u5F0F\uFF1A\u6539\u6587\u672C/\u5750\u6807\u540E\u70B9\u300C\u6682\u5B58\u4FEE\u6539\u300D" : "\u5DF2\u9000\u51FA\u7F16\u8F91\u6A21\u5F0F");
  }
  function applyEditUi(kind, id, w){
    var doc = currentDoc();
    if (!doc || !w) return;
    if (kind === "element") {
      var name = fieldVal(w, "e-name").trim();
      var summary = fieldVal(w, "e-summary").trim();
      if (!name) { alert("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A"); return; }
      if (!summary) { alert("\u804C\u8D23\u4E0D\u80FD\u4E3A\u7A7A"); return; }
      setEditOp("/elements/" + id + "/name", name);
      setEditOp("/elements/" + id + "/summary", summary);
      var tech = fieldVal(w, "e-tech").trim();
      if (tech) setEditOp("/elements/" + id + "/tech", tech);
      var viewId = doc.viewId || doc.defaultViewId;
      if (viewId) {
        var x = Number(fieldVal(w, "e-pin-x")), y = Number(fieldVal(w, "e-pin-y"));
        if (isFinite(x) && isFinite(y)) setEditOp("/views/" + viewId + "/layout/pins/" + id, [x, y]);
      }
    } else {
      var s = fieldVal(w, "e-summary").trim();
      if (!s) { alert("\u8BED\u4E49\u4E0D\u80FD\u4E3A\u7A7A"); return; }
      setEditOp("/relations/" + id + "/summary", s);
    }
    showToast("\u5DF2\u6682\u5B58\u4FEE\u6539\uFF08\u5171 " + Object.keys(currentEditOps()).length + " \u6761\uFF09");
  }
  function exportEdits(){
    var doc = currentDoc();
    if (!doc) return;
    var bucket = currentEditOps();
    var ops = [];
    for (var k in bucket) if (Object.prototype.hasOwnProperty.call(bucket, k)) ops.push(bucket[k]);
    if (!ops.length) { alert("\u8FD8\u6CA1\u6709\u6682\u5B58\u7684\u4FEE\u6539"); return; }
    var payload = {
      covenant: "0.1", doc: doc.docId, base_rev: doc.rev,
      actor: "human:you", intent: "HTML \u7F16\u8F91\uFF08\u6682\u5B58\uFF09", ops: ops
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = doc.docId.replace(/\\//g, "-") + ".edits.json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
    showToast("\u5DF2\u5BFC\u51FA edits.json\uFF1B\u8FD0\u884C covenant edit \u9884\u89C8/\u5E94\u7528");
  }

  function serverSave(){
    var api = window.__CVN_EDIT__;
    if (!api) { showToast("\u672A\u8FDE\u63A5\u7F16\u8F91\u670D\u52A1\uFF1A\u8BF7\u7528 covenant serve --edit \u6253\u5F00\u9875\u9762"); return; }
    var doc = currentDoc();
    if (!doc) return;
    var bucket = currentEditOps();
    var ops = [];
    for (var k in bucket) if (Object.prototype.hasOwnProperty.call(bucket, k)) ops.push(bucket[k]);
    if (!ops.length) { alert("\u8FD8\u6CA1\u6709\u6682\u5B58\u7684\u4FEE\u6539"); return; }
    var payload = { covenant: "0.1", doc: doc.docId, base_rev: doc.rev, actor: "human:you", intent: "HTML \u7F16\u8F91\uFF08\u7F16\u8F91\u6001\u670D\u52A1\uFF09", ops: ops };
    var accept = !!pendingDiff;
    fetch(api.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-covenant-token": api.token },
      body: JSON.stringify({ edits: payload, accept: accept })
    }).then(function(r){ return r.json(); }).then(function(res){
      if (!res.ok) { showToast("\u5931\u8D25\uFF1A" + (res.message || "\u672A\u77E5\u9519\u8BEF")); return; }
      if (!accept) {
        pendingDiff = res.diff || "\uFF08\u65E0\u5DEE\u5F02\uFF09";
        var aw = activeWin();
        var box = aw ? aw.el : document.getElementById("inspector");
        if (box) {
          var pre = box.querySelector("#edit-diff");
          if (!pre) { pre = document.createElement("pre"); pre.id = "edit-diff"; box.appendChild(pre); }
          pre.textContent = "\u9884\u89C8 diff\uFF08\u518D\u70B9\u300C\u786E\u8BA4\u5199\u56DE\u300D\uFF09\uFF1A\\n" + pendingDiff;
          pre.style.cssText = "max-height:240px;overflow:auto;background:#0b1220;color:#e2e8f0;padding:8px;border-radius:6px;font-size:11px;white-space:pre-wrap";
        }
        var b = document.getElementById("btn-edit-save");
        if (b) b.textContent = "\u786E\u8BA4\u5199\u56DE";
        showToast("\u5DF2\u751F\u6210\u9884\u89C8\uFF1A\u68C0\u67E5 diff \u540E\u786E\u8BA4\u5199\u56DE");
      } else {
        pendingDiff = null; editOps[doc.docId] = {}; updateEditPending();
        var b2 = document.getElementById("btn-edit-save");
        if (b2) b2.textContent = "\u9884\u89C8\u5E76\u5199\u56DE";
        showToast("\u5DF2\u5199\u56DE rev=" + res.rev + "\uFF08\u5907\u4EFD " + res.backup + "\uFF09");
      }
    }).catch(function(e){ showToast("\u8BF7\u6C42\u5931\u8D25\uFF1A" + e.message); });
  }

  if (wrap){
    wrap.addEventListener("wheel", function(ev){
      ev.preventDefault();
      zoomAt(ev.clientX, ev.clientY, ev.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    wrap.addEventListener("pointerdown", function(ev){
      if (ev.button !== 0) return;
      dragging = true; moved = false; captured = false; activePointerId = ev.pointerId;
      startX = ev.clientX; startY = ev.clientY; startTx = tx; startTy = ty;
      wrap.classList.add("dragging");
      // \u6CE8\u610F\uFF1A\u8FD9\u91CC\u4E0D\u80FD\u7ACB\u5373 setPointerCapture \u2014\u2014 \u90A3\u4F1A\u628A\u540E\u7EED click \u7684 target \u91CD\u5B9A\u5411\u5230 wrap\uFF0C
      // \u5BFC\u81F4\u8282\u70B9/\u8FDE\u7EBF\u7684\u70B9\u9009\u5904\u7406\u5668\u6536\u4E0D\u5230\u4E8B\u4EF6\uFF08\u60AC\u6D6E\u68C0\u67E5\u5668\u6253\u4E0D\u5F00\uFF09\u3002\u53EA\u5728\u771F\u6B63\u5F00\u59CB\u62D6\u62FD\u540E\u518D\u6355\u83B7\u3002
    });
    wrap.addEventListener("pointermove", function(ev){
      if (!dragging) return;
      var dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; panning = true; }
      if (moved && !captured) {
        try { wrap.setPointerCapture(ev.pointerId); captured = true; } catch (e) {}
      }
      if (moved){ tx = startTx + dx; ty = startTy + dy; userZoomed = true; applyTransform(); }
    });
    function endDrag(){
      dragging = false; wrap.classList.remove("dragging");
      // \u753B\u5E03\u5E73\u79FB\u7ED3\u675F\uFF1A\u89E3\u9664 panning \u5C01\u5370\uFF1B\u771F\u62D6\u8FC7\uFF08moved\uFF09\u5219\u518D\u5C01\u4E00\u5C0F\u6BB5\uFF0C
      // \u76D6\u4F4F\u91CA\u653E\u77AC\u95F4\u6D3E\u53D1\u5230\u8282\u70B9/\u8FDE\u7EBF\u4E0A\u7684\u6B8B\u4F59 pointerenter/click\uFF08\u4E0E\u5C0F\u7A97\u62D6\u62FD\u540C\u4E00\u7B56\u7565\uFF09\u3002
      if (panning) {
        panning = false;
        if (moved) pointerSuppressedUntil = Date.now() + SUPPRESS_AFTER_DRAG_MS;
      }
      if (captured && activePointerId !== null) {
        try { wrap.releasePointerCapture(activePointerId); } catch (e) {}
      }
      captured = false;
    }
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);
    wrap.addEventListener("dragstart", function(ev){ ev.preventDefault(); });
    wrap.addEventListener("selectstart", function(ev){ ev.preventDefault(); });
    wrap.addEventListener("dblclick", function(ev){ onCanvasDblclick(ev); });
    wrap.addEventListener("click", function(ev){
      if (moved) { moved = false; return; }
      if (ev.target === wrap || ev.target === stage) clearSelection();
    });
    window.addEventListener("resize", function(){ if (!userZoomed) fitView(); });
    var zi = document.getElementById("zoom-in");
    if (zi) zi.addEventListener("click", function(){ var r = wrap.getBoundingClientRect(); zoomAt(r.left + r.width/2, r.top + r.height/2, 1.25); });
    var zo = document.getElementById("zoom-out");
    if (zo) zo.addEventListener("click", function(){ var r = wrap.getBoundingClientRect(); zoomAt(r.left + r.width/2, r.top + r.height/2, 1/1.25); });
    var zf = document.getElementById("zoom-fit");
    if (zf) zf.addEventListener("click", fitView);
    var zr = document.getElementById("zoom-reset");
    if (zr) zr.addEventListener("click", function(){ scale = 1; tx = 0; ty = 0; userZoomed = true; applyTransform(); });
    window.addEventListener("keydown", function(ev){ if (ev.key === "Escape") { clearSelection(); closeCreateForm(); cancelConnecting(); } else { onElementKeydown(ev); onRelationKeydown(ev); } });
  }
  var nodeEls = document.querySelectorAll(".node");
  for (var q = 0; q < nodeEls.length; q++) {
    (function(el){
      el.addEventListener("pointerdown", function(ev){
        if (!editing || ev.button !== 0) return;
        var id = el.getAttribute("data-id");
        var doc = currentDoc();
        var pos = doc && doc.positions && doc.positions[id];
        if (!pos) return;
        ev.stopPropagation(); ev.preventDefault();
        nodeDrag = { id: id, el: el, startX: ev.clientX, startY: ev.clientY, ox: pos[0], oy: pos[1] };
        try { el.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      el.addEventListener("pointermove", function(ev){
        if (!nodeDrag || nodeDrag.el !== el) return;
        var dx = (ev.clientX - nodeDrag.startX) / scale;
        var dy = (ev.clientY - nodeDrag.startY) / scale;
        el.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      el.addEventListener("pointerup", function(ev){
        if (!nodeDrag || nodeDrag.el !== el) return;
        var dx = (ev.clientX - nodeDrag.startX) / scale;
        var dy = (ev.clientY - nodeDrag.startY) / scale;
        el.style.transform = "";
        var x = Math.round(nodeDrag.ox + dx), y = Math.round(nodeDrag.oy + dy);
        var doc = currentDoc();
        var viewId = doc ? (doc.viewId || doc.defaultViewId) : null;
        if (viewId) setEditOp("/views/" + viewId + "/layout/pins/" + nodeDrag.id, [x, y]);
        var aw = findWin("element", nodeDrag.id);
        if (aw) {
          var px2 = fieldOf(aw, "e-pin-x"), py2 = fieldOf(aw, "e-pin-y");
          if (px2 && py2) { px2.value = String(x); py2.value = String(y); }
        }
        nodeDrag = null;
        showToast("\u4F4D\u7F6E\u5DF2\u6682\u5B58\uFF08" + x + ", " + y + "\uFF09\uFF0C\u5BFC\u51FA/\u5199\u56DE\u751F\u6548");
      });
      el.addEventListener("pointercancel", function(){
        if (nodeDrag && nodeDrag.el === el) { el.style.transform = ""; nodeDrag = null; }
      });
    })(nodeEls[q]);
  }
  var ex = document.getElementById("btn-export"); if (ex) ex.addEventListener("click", exportPatch);
  var exAll = document.getElementById("btn-export-all"); if (exAll) exAll.addEventListener("click", exportAllPatches);
  var annSave = document.getElementById("btn-ann-save"); if (annSave) annSave.addEventListener("click", serverSaveAnnotations);
  try {
    if (localStorage.getItem("covenant:viewer:nav") === "off") document.body.classList.add("nav-collapsed");
  } catch (e) {}
  var navBtn = document.getElementById("btn-nav");
  if (navBtn) navBtn.addEventListener("click", function(){
    document.body.classList.toggle("nav-collapsed");
    try {
      localStorage.setItem("covenant:viewer:nav", document.body.classList.contains("nav-collapsed") ? "off" : "on");
    } catch (e) {}
    setTimeout(fitView, 0);
  });  var be = document.getElementById("btn-edit"); if (be) be.addEventListener("click", toggleEdit);
  var bx = document.getElementById("btn-edit-export"); if (bx) bx.addEventListener("click", exportEdits);
  var bs = document.getElementById("btn-edit-save"); if (bs) bs.addEventListener("click", serverSave);
  var rs = document.getElementById("btn-reset"); if (rs) rs.addEventListener("click", resetLocal);

${SCRIPT_EDIT_ELEMENTS}
${SCRIPT_EDIT_RELATIONS}
  if (DATA.docs.length) switchDoc(DATA.docs[0].key);
  setTimeout(fitView, 0);
})();
`;
function renderHtml(views, options = {}) {
  const title = options.title ?? views[0]?.doc.meta?.title ?? "Covenant";
  const docs = views.map(projectDoc);
  const total = views.reduce((n, v) => n + (v.doc.annotations?.length ?? 0), 0);
  const keyOf = (v) => v.viewId ? `${v.doc.id}#${v.viewId}` : v.doc.id;
  const labelOf = (v) => `${v.doc.meta?.title ?? v.doc.id}${v.viewTitle ? ` \xB7 ${v.viewTitle}` : ""}`;
  const grouped = /* @__PURE__ */ new Map();
  for (const v of views) {
    const g = docGroup(v);
    const list = grouped.get(g);
    if (list)
      list.push(v);
    else
      grouped.set(g, [v]);
  }
  const groupNames = [...grouped.keys()].sort((a, b) => groupRank(a) - groupRank(b));
  const firstGroup = views.length ? docGroup(views[0]) : "";
  const nav = groupNames.map((g) => {
    const buttons = grouped.get(g).map((v) => `<button class="views-doc" data-doc="${esc(keyOf(v))}">${esc(labelOf(v))}</button>`).join("\n        ");
    return `<div class="views-group${g === firstGroup ? " on" : ""}" data-group="${esc(g)}"><div class="views-group-title">${esc(g)}</div>
        ${buttons}
      </div>`;
  }).join("\n      ");
  const sections = views.map(
    (v, i) => `<section class="doc" data-doc="${esc(keyOf(v))}"${i === 0 ? "" : " hidden"}>
${v.svg}
</section>`
  ).join("\n");
  return [
    "<!DOCTYPE html>",
    '<html lang="zh-CN">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">`,
    `<title>${esc(title)}</title>`,
    `<style>${CSS}</style>`,
    "</head>",
    "<body>",
    "<header>",
    `<h1>${esc(title)}</h1>`,
    `<span class="sub">${views.length} \u5F20\u5951\u7EA6\u56FE \xB7 ${total} \u6761\u5DF2\u5165\u5E93\u6279\u6CE8 \xB7 \u6784\u5EFA\u671F\u6E32\u67D3 \xB7 \u65E0\u5916\u90E8\u8BF7\u6C42</span>`,
    '<span class="sp"></span>',
    '<button id="btn-nav" title="\u6536\u8D77/\u5C55\u5F00\u4FA7\u680F">\u2630</button>',
    '<div id="zoom">',
    '<button id="zoom-out" title="\u7F29\u5C0F">\u2212</button>',
    '<span id="zoom-label">100%</span>',
    '<button id="zoom-in" title="\u653E\u5927">+</button>',
    '<button id="zoom-fit" title="\u9002\u5E94\u7A97\u53E3">\u9002\u5E94</button>',
    '<button id="zoom-reset" title="100%">1:1</button>',
    "</div>",
    '<span class="sub" id="edit-pending" hidden>\u6682\u5B58\u4FEE\u6539 0</span>',
    '<button id="btn-edit" title="\u7F16\u8F91\u6587\u672C\u5C5E\u6027\u4E0E\u8282\u70B9\u4F4D\u7F6E">\u7F16\u8F91</button>',
    '<button id="btn-edit-export" hidden title="\u5BFC\u51FA edits.json\uFF0C\u7528 covenant edit \u5E94\u7528">\u5BFC\u51FA\u7F16\u8F91 JSON</button>',
    '<button id="btn-edit-save" hidden title="\u901A\u8FC7\u672C\u5730\u7F16\u8F91\u670D\u52A1\u9884\u89C8 diff \u5E76\u5199\u56DE">\u9884\u89C8\u5E76\u5199\u56DE</button>',
    '<span class="sub" id="pending">\u672A\u5BFC\u51FA\u6279\u6CE8 0</span>',
    '<button id="btn-reset">\u91CD\u7F6E\u672C\u5730\u6539\u52A8</button>',
    '<button id="btn-export" class="pri">\u5BFC\u51FA\u8865\u4E01 JSON</button>',
    '<button id="btn-export-all" title="\u628A\u6240\u6709\u6587\u6863\u7684\u6539\u52A8\u6253\u5305\u6210\u4E00\u4E2A covenant-all.patches.json">\u5BFC\u51FA\u5168\u90E8 JSON</button>',
    '<button id="btn-ann-save" class="pri" hidden title="\u628A\u6279\u6CE8\u6539\u52A8\u76F4\u63A5\u5199\u56DE .cvn.yaml\uFF08\u9700 pnpm edit:serve\uFF09">\u5199\u56DE</button>',
    "</header>",
    '<div id="shell">',
    `<aside id="views">
      <input id="views-search" type="text" placeholder="\u641C\u7D22\u67B6\u6784\u56FE\u2026" style="width:100%;padding:5px 8px;margin-bottom:6px;border:1px solid var(--line);border-radius:6px;font:inherit;font-size:12px;color:var(--ink2);background:var(--surface);outline:none">
      ${nav}
</aside>`,
    "<main>",
    `<div id="stage-wrap"><div id="stage">
${sections}
</div></div>`,
    '<div id="tip">\u6EDA\u8F6E\u7F29\u653E \xB7 \u62D6\u62FD\u5E73\u79FB \xB7 \u53CC\u51FB\u653E\u5927 \xB7 \u60AC\u505C\u9884\u89C8 \xB7 \u70B9\u51FB\u5143\u7D20/\u8FDE\u7EBF\u6807\u6CE8</div>',
    '<svg id="insp-guides" aria-hidden="true" hidden></svg>',
    '<div id="inspector" hidden class="cvn-win"></div>',
    "</main>",
    "</div>",
    "<footer><span>\u7531 covenant \u6784\u5EFA</span><span>\u53EA\u8BFB\u8BED\u4E49 + \u672C\u5730\u6279\u6CE8 \xB7 \u5BFC\u51FA\u540E\u4EA4\u7ED9 CLI/Agent \u6821\u9A8C\u5165\u5E93</span><span>\u8BED\u4E49\u526F\u672C\u5185\u5D4C\u4E8E #covenant-data</span></footer>",
    `<script id="covenant-data" type="application/json">${safeJson({ version: COVENANT_VERSION, docs })}</script>`,
    `<script>${SCRIPT}</script>`,
    "</body>",
    "</html>"
  ].join("\n");
}

// packages/render/src/index.ts
var THEME = {
  labelBg: "#ffffff",
  labelStroke: "#cbd5e1",
  junctionDot: "#0f172a",
  bg: "#ffffff",
  nodeFill: {
    container: "#ffffff",
    "external-system": "#fff7ed",
    datastore: "#f1f5f9",
    queue: "#fdf4ff",
    person: "#f0f9ff",
    process: "#ffffff",
    "data-store": "#f1f5f9",
    "external-entity": "#fff7ed",
    start: "#ecfdf5",
    end: "#fef2f2",
    decision: "#fffbeb",
    io: "#f5f3ff",
    predefined: "#f8fafc",
    subprocess: "#f8fafc",
    actor: "#f0f9ff",
    initial: "#dcfce7",
    final: "#fee2e2",
    state: "#ffffff",
    choice: "#fffbeb",
    composite: "#f8fafc",
    participant: "#ffffff",
    component: "#eef2ff",
    interface: "#f0fdf4",
    "container-ref": "#f8fafc",
    module: "#ffffff",
    package: "#f8fafc",
    file: "#ffffff",
    function: "#f0f9ff",
    external: "#fff7ed"
  },
  dashedKinds: /* @__PURE__ */ new Set([
    "datastore",
    "data-store",
    "external-system",
    "external-entity",
    "container-ref",
    "external"
  ]),
  nodeStroke: "#94a3b8",
  text: "#0f172a",
  meta: "#64748b",
  tag: "#94a3b8",
  edge: "#94a3b8",
  edgeLabel: "#64748b",
  badge: "#dc2626",
  frame: "#2563eb",
  font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
};
function esc2(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function textWidth(text, fontPx) {
  let units = 0;
  for (const ch of text) {
    units += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.55;
  }
  return units * fontPx;
}
function fit(text, maxPx, fontPx) {
  const src = String(text ?? "");
  if (textWidth(src, fontPx) <= maxPx)
    return src;
  let out = "";
  for (const ch of src) {
    if (textWidth(out + ch + "\u2026", fontPx) > maxPx)
      break;
    out += ch;
  }
  return out + "\u2026";
}
function pointsToPath(points) {
  if (points.length === 0)
    return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ");
}
function segmentParams(a, b, c, d) {
  const rx = b.x - a.x, ry = b.y - a.y;
  const sx = d.x - c.x, sy = d.y - c.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-9)
    return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / denom;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / denom;
  if (t <= 0 || t >= 1 || u <= 0 || u >= 1)
    return null;
  return { t, u };
}
function nearNode(p, nodes) {
  return nodes.some((r) => p.x > r.x - 8 && p.x < r.x + r.w + 8 && p.y > r.y - 8 && p.y < r.y + r.h + 8);
}
function edgeCrossings(points, others, nodes) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    for (const other of others) {
      for (let j = 0; j < other.length - 1; j++) {
        const c = other[j], d = other[j + 1];
        const hit = segmentParams(a, b, c, d);
        if (!hit)
          continue;
        const p = { x: a.x + (b.x - a.x) * hit.t, y: a.y + (b.y - a.y) * hit.t };
        if (nearNode(p, nodes))
          continue;
        if (Math.hypot(p.x - a.x, p.y - a.y) < 10 || Math.hypot(p.x - b.x, p.y - b.y) < 10)
          continue;
        out.push({ seg: i, t: hit.t, x: p.x, y: p.y });
      }
    }
  }
  out.sort((m, n) => m.seg - n.seg || m.t - n.t);
  const dedup = [];
  for (const c of out) {
    if (dedup.some((q2) => Math.hypot(q2.x - c.x, q2.y - c.y) < 5))
      continue;
    dedup.push(c);
  }
  return dedup;
}
function distPointSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-9)
    return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
function solidJoinPoints(edges, nodes) {
  const out = [];
  for (let i = 0; i < edges.length; i++) {
    const verts = edges[i];
    for (const vi of [0, verts.length - 1]) {
      const p = verts[vi];
      if (nearNode(p, nodes))
        continue;
      let hit = false;
      for (let j = 0; j < edges.length && !hit; j++) {
        if (j === i)
          continue;
        const other = edges[j];
        for (let k = 0; k < other.length - 1; k++) {
          if (distPointSegment(p, other[k], other[k + 1]) <= 2) {
            hit = true;
            break;
          }
        }
      }
      if (hit && !out.some((q2) => Math.hypot(q2.x - p.x, q2.y - p.y) < 4))
        out.push(p);
    }
  }
  return out;
}
function crossingMarkers(geoms, crossings, nodes) {
  const out = [];
  for (const p of solidJoinPoints(geoms.map((g) => g.points), nodes)) {
    out.push({ x: p.x, y: p.y, kind: "solid" });
  }
  for (const p of crossings) {
    if (nearNode(p, nodes))
      continue;
    if (out.some((q2) => Math.hypot(q2.x - p.x, q2.y - p.y) < 4))
      continue;
    if (out.some((q2) => q2.kind === "hollow" && Math.hypot(q2.x - p.x, q2.y - p.y) < 4))
      continue;
    out.push({ x: p.x, y: p.y, kind: "hollow" });
  }
  return out;
}
var round = (n) => Math.round(n * 100) / 100;
var LABEL_FONT = 10.5;
var LABEL_BOX_H = 11;
var LABEL_BASELINE_OFFSET = 2.5;
function labelBox(p, width) {
  return {
    x: p.x - width / 2 - 2,
    y: p.y - LABEL_BOX_H / 2,
    w: width + 4,
    h: LABEL_BOX_H
  };
}
function hitsAny(box, obstacles) {
  return obstacles.some(
    (o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h
  );
}
function orientation(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function segmentsIntersect(a, b, c, d) {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  const eps = 1e-9;
  if ((o1 > eps && o2 < -eps || o1 < -eps && o2 > eps) && (o3 > eps && o4 < -eps || o3 < -eps && o4 > eps))
    return true;
  return false;
}
function segmentHitsRect(a, b, box) {
  const inside = (p) => p.x >= box.x - 0.5 && p.x <= box.x + box.w + 0.5 && p.y >= box.y - 0.5 && p.y <= box.y + box.h + 0.5;
  if (inside(a) || inside(b))
    return true;
  const corners = [
    { x: box.x, y: box.y },
    { x: box.x + box.w, y: box.y },
    { x: box.x + box.w, y: box.y + box.h },
    { x: box.x, y: box.y + box.h }
  ];
  for (let i = 0; i < 4; i++) {
    if (segmentsIntersect(a, b, corners[i], corners[(i + 1) % 4]))
      return true;
  }
  return false;
}
function hitsEdge(box, avoid) {
  if (!avoid || avoid.length === 0)
    return false;
  return avoid.some(([a, b]) => segmentHitsRect(a, b, box));
}
function fallbackLabelPoint(primary, width, occupied) {
  const radii = [16, 32, 48, 64, 80, 96];
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1]
  ];
  for (const r of radii) {
    for (const [dx, dy] of dirs) {
      const p = { x: primary.x + dx * r, y: primary.y + dy * r };
      if (!hitsAny(labelBox(p, width), occupied))
        return p;
    }
  }
  return null;
}
function placeLabels(requests, obstacles) {
  const occupied = [...obstacles];
  const placedBoxes = [];
  const overlapArea = (a, b) => {
    const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    return w * h;
  };
  const placed = [];
  for (const req of requests) {
    const width = textWidth(req.text, LABEL_FONT);
    let chosen = null;
    for (const cand of req.candidates) {
      const box2 = labelBox(cand, width);
      if (!hitsAny(box2, occupied) && !hitsEdge(box2, req.avoid)) {
        chosen = cand;
        break;
      }
    }
    if (!chosen) {
      if (req.attach) {
        let best = req.primary;
        let bestScore = Number.POSITIVE_INFINITY;
        for (const cand of req.candidates) {
          const box2 = labelBox(cand, width);
          let nodeArea = 0;
          for (const o of obstacles)
            nodeArea += overlapArea(box2, o);
          let labelArea = 0;
          for (const o of placedBoxes)
            labelArea += overlapArea(box2, o);
          const score = nodeArea * 1e6 + labelArea * 1e3 + (hitsEdge(box2, req.avoid) ? 1 : 0);
          if (score < bestScore) {
            bestScore = score;
            best = cand;
          }
        }
        chosen = best;
      } else {
        chosen = fallbackLabelPoint(req.primary, width, occupied) ?? req.primary;
      }
    }
    const box = labelBox(chosen, width);
    placed.push({ x: chosen.x, y: chosen.y, width });
    occupied.push(box);
    placedBoxes.push(box);
  }
  return placed;
}
function edgeLabelText(rel) {
  return relationLabelText(rel);
}
function kindFill(kind) {
  return THEME.nodeFill[kind] ?? "#ffffff";
}
function isDashed(kind) {
  return THEME.dashedKinds.has(kind);
}
var IMPL_RANK = {
  implemented: 0,
  partial: 1,
  planned: 2,
  not_connected: 3,
  unknown: 4
};
var IMPL_PAINT = {
  partial: { dash: "7 4" },
  planned: { dash: "2 3", opacity: ".72" },
  not_connected: { stroke: "#8b98a5", dash: "5 5", opacity: ".8" },
  unknown: { stroke: "#9a6a00", dash: "2 3" }
};
function elementStatus(el) {
  return el.impl_status ?? "implemented";
}
function relationStatus(rel, elementStatusById) {
  if (rel.impl_status)
    return rel.impl_status;
  const a = elementStatusById.get(rel.from) ?? "implemented";
  const b = elementStatusById.get(rel.to) ?? "implemented";
  return IMPL_RANK[a] >= IMPL_RANK[b] ? a : b;
}
function statusMaps(doc) {
  const elements = /* @__PURE__ */ new Map();
  for (const el of doc.elements ?? [])
    elements.set(el.id, elementStatus(el));
  const relations = /* @__PURE__ */ new Map();
  for (const rel of doc.relations ?? [])
    relations.set(rel.id, relationStatus(rel, elements));
  const all = [...relations.values()];
  return {
    elements,
    relations,
    needsMutedMarker: all.includes("not_connected"),
    needsUnknownMarker: all.includes("unknown")
  };
}
function elementPaintAttrs(eff, baseDash) {
  if (eff === "implemented") {
    return ` stroke="${THEME.nodeStroke}" stroke-width="1.5"${baseDash ? ` stroke-dasharray="${baseDash}"` : ""}`;
  }
  const p = IMPL_PAINT[eff];
  return ` stroke="${p.stroke ?? THEME.nodeStroke}" stroke-width="1.5" stroke-dasharray="${p.dash}"${p.opacity ? ` opacity="${p.opacity}"` : ""}`;
}
function junctionPaintAttrs(eff) {
  if (eff === "implemented")
    return ` stroke="${THEME.bg}" stroke-width="1.5"`;
  const p = IMPL_PAINT[eff];
  return ` stroke="${p.stroke ?? THEME.nodeStroke}" stroke-width="1.5" stroke-dasharray="${p.dash}"${p.opacity ? ` opacity="${p.opacity}"` : ""}`;
}
function edgePaint(eff, strokeWidth = 1.6) {
  if (eff === "implemented") {
    return { attrs: ` stroke="${THEME.edge}" stroke-width="${strokeWidth}"`, marker: "cvn-arrow" };
  }
  const p = IMPL_PAINT[eff];
  const marker = eff === "not_connected" ? "cvn-arrow-muted" : eff === "unknown" ? "cvn-arrow-unknown" : "cvn-arrow";
  return {
    attrs: ` stroke="${p.stroke ?? THEME.edge}" stroke-width="${strokeWidth}" stroke-dasharray="${p.dash}"${p.opacity ? ` opacity="${p.opacity}"` : ""}`,
    marker
  };
}
function arrowMarkerDefs(needsMuted, needsUnknown) {
  const one = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`;
  let defs = `<defs>${one("cvn-arrow", THEME.edge)}`;
  if (needsMuted)
    defs += one("cvn-arrow-muted", "#8b98a5");
  if (needsUnknown)
    defs += one("cvn-arrow-unknown", "#9a6a00");
  return `${defs}</defs>`;
}
function annotationCounts(doc, kind, id) {
  const res = { whole: 0, segments: /* @__PURE__ */ new Map() };
  for (const a of doc.annotations ?? []) {
    const t = a.target;
    if (t?.kind !== kind || t?.id !== id)
      continue;
    if (a.status !== "open" && a.status !== "ack")
      continue;
    const seg = t.segment;
    if (kind === "relation" && typeof seg === "number" && Number.isInteger(seg) && seg >= 0) {
      res.segments.set(seg, (res.segments.get(seg) ?? 0) + 1);
    } else {
      res.whole += 1;
    }
  }
  return res;
}
function openAnnotations(doc, kind, id) {
  return annotationCounts(doc, kind, id).whole;
}
function badge(x, y, n) {
  return [
    `<g class="badge"><circle cx="${round(x)}" cy="${round(y)}" r="10" fill="${THEME.badge}" stroke="#fff" stroke-width="1.5"/>`,
    `<text x="${round(x)}" y="${round(y + 3.6)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${n}</text></g>`
  ].join("");
}
function verifiedBadge(x, y) {
  return `<g class="verified-badge" pointer-events="none"><circle cx="${round(x)}" cy="${round(y)}" r="8" fill="#16a34a" stroke="#fff" stroke-width="1.5"/><path d="M${round(x - 3.5)} ${round(y)} L${round(x - 1)} ${round(y + 2.8)} L${round(x + 3.5)} ${round(y - 2.5)}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function frameBox(rects) {
  if (rects.length === 0)
    return null;
  const pad = 18;
  const x = Math.min(...rects.map((r) => r.x)) - pad;
  const y = Math.min(...rects.map((r) => r.y)) - pad - 14;
  const x2 = Math.max(...rects.map((r) => r.x + r.w)) + pad;
  const y2 = Math.max(...rects.map((r) => r.y + r.h)) + pad;
  return { x, y, w: x2 - x, h: y2 - y };
}
function renderSequenceSvg(doc, layout2, options = {}) {
  const includeIds = new Set(Object.keys(layout2.nodes));
  const includeRelationIds = new Set(layout2.edges.map((e) => e.id));
  const seq2 = layoutSequence(doc, { includeIds, includeRelationIds });
  const title = options.title ?? doc.meta?.title ?? doc.id;
  const out = [];
  const W = seq2.width;
  const H = seq2.height;
  const bottom = H - 24;
  const status = statusMaps(doc);
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="cvn-title cvn-desc" font-family="${THEME.font}">`
  );
  out.push(`<title id="cvn-title">${esc2(title)}</title>`);
  out.push(`<desc id="cvn-desc">${esc2(doc.meta?.purpose ?? "")}</desc>`);
  out.push(arrowMarkerDefs(status.needsMutedMarker, status.needsUnknownMarker));
  out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${THEME.bg}"/>`);
  for (const p of seq2.participants) {
    const cx = p.x + p.w / 2;
    const eff = status.elements.get(p.id) ?? "implemented";
    out.push(`<g class="participant" data-id="${esc2(p.id)}">`);
    out.push(
      `<rect x="${round(p.x)}" y="${round(seq2.headerY)}" width="${round(p.w)}" height="${seq2.headerH}" rx="6" fill="${THEME.nodeFill.participant ?? "#ffffff"}"${elementPaintAttrs(eff, "")}/>`
    );
    out.push(
      `<text x="${round(cx)}" y="${round(seq2.headerY + seq2.headerH / 2 + 4.5)}" text-anchor="middle" font-size="12.5" font-weight="650" fill="${THEME.text}">${esc2(fit(p.name, p.w - 20, 12.5))}</text>`
    );
    out.push(
      `<line x1="${round(cx)}" y1="${round(seq2.headerY + seq2.headerH)}" x2="${round(cx)}" y2="${round(bottom)}" stroke="${THEME.frame}" stroke-width="1" stroke-dasharray="4 4"/>`
    );
    out.push(`</g>`);
    const n = openAnnotations(doc, "element", p.id);
    if (n > 0 && options.showBadges !== false)
      out.push(badge(p.x + p.w - 10, seq2.headerY + 10, n));
  }
  for (const m of seq2.messages) {
    const eff = status.relations.get(m.relId) ?? "implemented";
    const paint = edgePaint(eff, 1.5);
    const dash = eff === "implemented" && m.kind === "reply" ? ' stroke-dasharray="5 3"' : "";
    out.push(`<g class="message kind-${esc2(m.kind)}" data-id="${esc2(m.relId)}">`);
    if (m.self) {
      const x = m.fromX;
      out.push(
        `<path d="M${round(x)},${round(m.y)} h34 v20 h-34" fill="none"${paint.attrs}${dash} marker-end="url(#${paint.marker})"/>`
      );
      out.push(
        `<text x="${round(x + 40)}" y="${round(m.y - 4)}" font-size="10.5" fill="${THEME.edgeLabel}">${esc2(`${m.index}. ${m.label}`)}</text>`
      );
    } else {
      out.push(
        `<line x1="${round(m.fromX)}" y1="${round(m.y)}" x2="${round(m.toX)}" y2="${round(m.y)}"${paint.attrs}${dash} marker-end="url(#${paint.marker})"/>`
      );
      const mid = (m.fromX + m.toX) / 2;
      out.push(
        `<text x="${round(mid)}" y="${round(m.y - 6)}" text-anchor="middle" font-size="10.5" fill="${THEME.edgeLabel}">${esc2(`${m.index}. ${m.label}`)}</text>`
      );
    }
    out.push(`</g>`);
    const counts = annotationCounts(doc, "relation", m.relId);
    if (counts.whole > 0 && options.showBadges !== false) {
      out.push(badge(m.fromX + 14, m.y - 20, counts.whole));
    }
    if (counts.segments.size > 0 && options.showBadges !== false) {
      const midX = m.self ? m.fromX + 17 : (m.fromX + m.toX) / 2;
      for (const count of counts.segments.values()) {
        out.push(badge(midX, m.y - 20, count));
      }
    }
  }
  out.push(`</svg>`);
  return out.join("\n");
}
function renderSvg(doc, layout2, options = {}) {
  if (doc.profile === "sequence@1") {
    return renderSequenceSvg(doc, layout2, options);
  }
  const title = options.title ?? doc.meta?.title ?? doc.id;
  const out = [];
  const W = layout2.width;
  const H = layout2.height;
  const status = statusMaps(doc);
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="cvn-title cvn-desc" font-family="${THEME.font}">`
  );
  out.push(`<title id="cvn-title">${esc2(title)}</title>`);
  out.push(`<desc id="cvn-desc">${esc2(doc.meta?.purpose ?? "")}</desc>`);
  out.push(arrowMarkerDefs(status.needsMutedMarker, status.needsUnknownMarker));
  out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${THEME.bg}"/>`);
  for (const frame of doc.frames ?? []) {
    const rects = (frame.members ?? []).map((m) => layout2.nodes[m]).filter((r) => Boolean(r));
    const box = frameBox(rects);
    if (!box)
      continue;
    out.push(
      `<g class="frame"><rect x="${round(box.x)}" y="${round(box.y)}" width="${round(box.w)}" height="${round(box.h)}" rx="10" fill="none" stroke="${THEME.frame}" stroke-width="1.4" stroke-dasharray="8 4"/>`,
      `<text x="${round(box.x + 10)}" y="${round(box.y + 18)}" font-size="11.5" fill="${THEME.frame}" font-weight="600">${esc2(frame.name)}</text></g>`
    );
  }
  const nodeStyle = options.view?.present?.node_style ?? "box";
  const junction = nodeStyle === "junction";
  const edgeGeoms = layout2.edges.map((edge) => {
    const rel = (doc.relations ?? []).find((r) => r.id === edge.id);
    if (!rel)
      return null;
    let points = edge.points.map((p) => ({ x: p.x, y: p.y }));
    if (junction) {
      const from = layout2.nodes[rel.from];
      const to = layout2.nodes[rel.to];
      if (from && to) {
        points = [
          { x: from.x + from.w / 2, y: from.y + from.h / 2 },
          { x: to.x + to.w / 2, y: to.y + to.h / 2 }
        ];
      }
    }
    return { edge, rel, points, lane: edge.lane ?? 0 };
  }).filter((g) => g !== null);
  const nodeRects = Object.values(layout2.nodes);
  const edgeParts = [];
  const labelRequests = [];
  const badgeIndexes = [];
  const segmentBadges = [];
  const hollowCrossings = [];
  const allSegments = [];
  edgeGeoms.forEach((g, owner) => {
    for (let k = 0; k + 1 < g.points.length; k++) {
      allSegments.push({ owner, seg: [g.points[k], g.points[k + 1]] });
    }
  });
  for (let i = 0; i < edgeGeoms.length; i++) {
    const { edge, rel, points, lane } = edgeGeoms[i];
    const earlier = edgeGeoms.slice(0, i).map((g) => g.points);
    for (const hit of edgeCrossings(points, earlier, nodeRects)) {
      hollowCrossings.push({ x: hit.x, y: hit.y });
    }
    const d = pointsToPath(points);
    const paint = edgePaint(status.relations.get(edge.id) ?? "implemented");
    edgeParts.push(
      `<g class="edge" data-id="${esc2(edge.id)}"><path d="${d}" fill="none" stroke="transparent" stroke-width="10" pointer-events="stroke"/><path d="${d}" fill="none"${paint.attrs} marker-end="url(#${paint.marker})"/></g>`
    );
    const p = points;
    const segs = [];
    if (p.length === 2)
      segs.push([p[0], p[1]]);
    else
      for (let k = 0; k + 1 < p.length; k++)
        segs.push([p[k], p[k + 1]]);
    const primarySeg = p.length === 2 ? 0 : edge.labelSegment?.[0] ?? Math.min(1, segs.length - 1);
    const orderedSegs = [];
    if (segs[primarySeg])
      orderedSegs.push(segs[primarySeg]);
    segs.forEach((s, k) => {
      if (k !== primarySeg)
        orderedSegs.push(s);
    });
    const laneShift = (lane % 5 - 2) * 0.055;
    const ts = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9].map(
      (t) => Math.min(0.94, Math.max(0.06, t + laneShift))
    );
    const candidates = [];
    for (const seg of orderedSegs) {
      for (const t of ts) {
        const cand = {
          x: seg[0].x + (seg[1].x - seg[0].x) * t,
          y: seg[0].y + (seg[1].y - seg[0].y) * t
        };
        if (!candidates.some((q2) => Math.hypot(q2.x - cand.x, q2.y - cand.y) < 1)) {
          candidates.push(cand);
        }
      }
    }
    labelRequests.push({
      text: edgeLabelText(rel),
      primary: candidates[0],
      candidates,
      attach: true,
      avoid: allSegments.filter((s) => s.owner !== i).map((s) => s.seg)
    });
    const counts = annotationCounts(doc, "relation", edge.id);
    if (counts.whole > 0 && options.showBadges !== false) {
      badgeIndexes.push({ index: labelRequests.length - 1, n: counts.whole });
    }
    if (counts.segments.size > 0 && options.showBadges !== false) {
      segmentBadges.push({ points, segments: counts.segments });
    }
  }
  const nodeObstacles = Object.values(layout2.nodes).map((r) => ({
    x: r.x - 2,
    y: r.y - 2,
    w: r.w + 4,
    h: r.h + 4
  }));
  const placedLabels = placeLabels(labelRequests, nodeObstacles);
  out.push(...edgeParts);
  for (const m of crossingMarkers(edgeGeoms, hollowCrossings, nodeRects)) {
    out.push(
      m.kind === "solid" ? `<circle class="crossing crossing-solid" cx="${round(m.x)}" cy="${round(m.y)}" r="3" fill="${THEME.edge}" stroke="none" pointer-events="none"/>` : `<circle class="crossing crossing-hollow" cx="${round(m.x)}" cy="${round(m.y)}" r="3.2" fill="${THEME.bg}" stroke="${THEME.edge}" stroke-width="1.3" pointer-events="none"/>`
    );
  }
  for (let i = 0; i < placedLabels.length; i++) {
    const l = placedLabels[i];
    const req = labelRequests[i];
    out.push(
      `<text class="edge-label" x="${round(l.x)}" y="${round(l.y + LABEL_BASELINE_OFFSET)}" text-anchor="middle" font-size="${LABEL_FONT}" fill="${THEME.edgeLabel}" stroke="${THEME.labelBg}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke">${esc2(req.text)}</text>`
    );
  }
  for (const b of badgeIndexes) {
    const l = placedLabels[b.index];
    if (l)
      out.push(badge(l.x + Math.max(18, l.width / 2 + 8), l.y - 10, b.n));
  }
  for (const sb of segmentBadges) {
    const entries = [...sb.segments.entries()].sort((a, b) => a[0] - b[0]);
    for (const [seg, count] of entries) {
      const mid = segmentMidpoint(sb.points, seg);
      out.push(badge(mid.x, mid.y - 10, count));
    }
  }
  const nameById = new Map((doc.elements ?? []).map((e) => [e.id, e.name]));
  for (const el of doc.elements ?? []) {
    const r = layout2.nodes[el.id];
    if (!r)
      continue;
    const kind = el.kind;
    const eff = status.elements.get(el.id) ?? "implemented";
    const baseDash = isDashed(kind) ? "6 3" : "";
    const shapeAttrs = elementPaintAttrs(eff, baseDash);
    const fill = kindFill(kind);
    out.push(`<g class="node kind-${esc2(kind)}" data-id="${esc2(el.id)}">`);
    if (junction) {
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      out.push(
        `<circle cx="${round(cx)}" cy="${round(cy)}" r="6" fill="${THEME.junctionDot}"${junctionPaintAttrs(eff)}/>`,
        `<text x="${round(cx)}" y="${round(cy + 22)}" text-anchor="middle" font-size="12" font-weight="650" fill="${THEME.text}">${esc2(fit(el.name, 180, 12))}</text>`
      );
      out.push(`</g>`);
      const jn = openAnnotations(doc, "element", el.id);
      if (jn > 0 && options.showBadges !== false)
        out.push(badge(r.x + r.w - 12, r.y + 12, jn));
      if (el.props?.user_verified)
        out.push(verifiedBadge(r.x + r.w + 4, r.y));
      continue;
    }
    if (kind === "decision") {
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const pts = [
        `${round(cx)},${round(r.y)}`,
        `${round(r.x + r.w)},${round(cy)}`,
        `${round(cx)},${round(r.y + r.h)}`,
        `${round(r.x)},${round(cy)}`
      ].join(" ");
      out.push(
        `<polygon points="${pts}" fill="${fill}"${shapeAttrs}/>`
      );
      out.push(
        `<text x="${round(cx)}" y="${round(cy - 2)}" text-anchor="middle" font-size="12.5" font-weight="650" fill="${THEME.text}">${esc2(fit(el.name, r.w * 0.6, 12.5))}</text>`
      );
      if (el.summary) {
        out.push(
          `<text x="${round(cx)}" y="${round(cy + 14)}" text-anchor="middle" font-size="10" fill="${THEME.tag}">${esc2(fit(el.summary, r.w * 0.55, 10))}</text>`
        );
      }
    } else if (kind === "start" || kind === "end" || kind === "initial" || kind === "final") {
      out.push(
        `<rect x="${round(r.x)}" y="${round(r.y)}" width="${round(r.w)}" height="${round(r.h)}" rx="${Math.round(r.h / 2)}" fill="${fill}"${elementPaintAttrs(eff, "")}/>`
      );
      out.push(
        `<text x="${round(r.x + r.w / 2)}" y="${round(r.y + r.h / 2 + 4.5)}" text-anchor="middle" font-size="13" font-weight="650" fill="${THEME.text}">${esc2(fit(el.name, r.w - 40, 13))}</text>`
      );
    } else if (kind === "io") {
      const skew = 18;
      const pts = [
        `${round(r.x + skew)},${round(r.y)}`,
        `${round(r.x + r.w)},${round(r.y)}`,
        `${round(r.x + r.w - skew)},${round(r.y + r.h)}`,
        `${round(r.x)},${round(r.y + r.h)}`
      ].join(" ");
      out.push(
        `<polygon points="${pts}" fill="${fill}"${shapeAttrs}/>`
      );
      out.push(
        `<text x="${round(r.x + 12 + skew)}" y="${round(r.y + 26)}" font-size="13" font-weight="650" fill="${THEME.text}">${esc2(fit(el.name, r.w - 24 - skew * 2, 13))}</text>`
      );
      if (el.summary) {
        out.push(
          `<text x="${round(r.x + 12 + skew)}" y="${round(r.y + 60)}" font-size="10.5" fill="${THEME.tag}">${esc2(fit(el.summary, r.w - 24 - skew * 2, 10.5))}</text>`
        );
      }
    } else {
      const rx = kind === "attribute" ? Math.round(Math.min(r.h / 2, 30)) : kind === "entity" ? 4 : 8;
      out.push(
        `<rect x="${round(r.x)}" y="${round(r.y)}" width="${round(r.w)}" height="${round(r.h)}" rx="${rx}" fill="${fill}"${shapeAttrs}/>`
      );
      out.push(
        `<text x="${round(r.x + 12)}" y="${round(r.y + 24)}" font-size="13" font-weight="650" fill="${THEME.text}">${esc2(fit(el.name, r.w - 24, 13))}</text>`
      );
      const parentName = el.parent ? nameById.get(el.parent) : void 0;
      const metaLine = [el.tech, parentName ? `@${parentName}` : ""].filter((s) => Boolean(s)).join(" \xB7 ");
      if (metaLine) {
        out.push(
          `<text x="${round(r.x + 12)}" y="${round(r.y + 42)}" font-size="11" fill="${THEME.meta}">${esc2(fit(metaLine, r.w - 24, 11))}</text>`
        );
      }
      if (el.summary) {
        out.push(
          `<text x="${round(r.x + 12)}" y="${round(r.y + 60)}" font-size="10.5" fill="${THEME.tag}">${esc2(fit(el.summary, r.w - 24, 10.5))}</text>`
        );
      }
    }
    out.push(`</g>`);
    if (el.props?.user_verified)
      out.push(verifiedBadge(r.x + r.w + 4, r.y));
    const n = openAnnotations(doc, "element", el.id);
    if (n > 0 && options.showBadges !== false)
      out.push(badge(r.x + r.w - 12, r.y + 12, n));
  }
  out.push(`</svg>`);
  return out.join("\n");
}

// packages/cli/src/serve.ts
import { createServer } from "node:http";
import { createReadStream, existsSync as existsSync3, readFileSync as readFileSync6, readdirSync as readdirSync3, statSync as statSync3 } from "node:fs";
import { extname, join as join7, resolve as resolve3, sep as sep2 } from "node:path";
var MIME = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};
var MAX_BODY = 4 * 1024 * 1024;
async function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("\u8BF7\u6C42\u4F53\u8FC7\u5927"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
function json3(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(text);
}
function makeDocFinder(root) {
  const cache = /* @__PURE__ */ new Map();
  let scanned = false;
  const skip = /* @__PURE__ */ new Set(["node_modules", "dist", ".git", ".audit", ".pnpm-store"]);
  const walk = (dir) => {
    for (const entry of readdirSync3(dir, { withFileTypes: true })) {
      if (skip.has(entry.name))
        continue;
      const p = join7(dir, entry.name);
      if (entry.isDirectory()) {
        walk(p);
      } else if (entry.name.endsWith(".cvn.yaml")) {
        try {
          const parsed = parseDocument(readFileSync6(p, "utf8"), p);
          if (parsed.doc?.id)
            cache.set(parsed.doc.id, p);
        } catch {
        }
      }
    }
  };
  return (docId) => {
    if (!scanned) {
      walk(root);
      scanned = true;
    }
    return cache.get(docId) ?? null;
  };
}
function injectEditScript(html, token) {
  const cfg = JSON.stringify({ endpoint: "/api/edit", patchEndpoint: "/api/patch", token });
  const script = `<script>window.__CVN_EDIT__=${cfg};</script>`;
  const head = html.indexOf("<head>");
  if (head < 0)
    return script + html;
  return html.slice(0, head + 6) + script + html.slice(head + 6);
}
async function handleEditApi(req, res, edit, findDoc, pathname) {
  if (pathname === "/api/rev") {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const token0 = req.headers["x-covenant-token"];
    if (typeof token0 !== "string" || token0 !== edit.token) {
      json3(res, 401, { ok: false, message: "token \u65E0\u6548" });
      return;
    }
    const docId2 = url.searchParams.get("doc") ?? "";
    if (!docId2) {
      json3(res, 400, { ok: false, message: "\u7F3A\u5C11 doc \u53C2\u6570" });
      return;
    }
    const docPath2 = findDoc(docId2);
    if (!docPath2) {
      json3(res, 404, { ok: false, message: `\u627E\u4E0D\u5230\u6587\u6863 ${docId2}` });
      return;
    }
    const parsed = parseDocument(readFileSync6(docPath2, "utf8"), docPath2);
    if (!parsed.doc) {
      json3(res, 422, { ok: false, message: "\u6587\u6863\u89E3\u6790\u5931\u8D25", findings: parsed.findings });
      return;
    }
    json3(res, 200, { ok: true, doc: docId2, rev: parsed.doc.meta?.rev ?? 1, path: docPath2 });
    return;
  }
  if (pathname !== "/api/edit" && pathname !== "/api/patch") {
    json3(res, 404, { ok: false, message: "\u672A\u77E5 API" });
    return;
  }
  const token = req.headers["x-covenant-token"];
  if (typeof token !== "string" || token !== edit.token) {
    json3(res, 401, { ok: false, message: "token \u65E0\u6548\uFF1A\u8BF7\u4ECE covenant serve --edit \u542F\u52A8\u7684\u9875\u9762\u64CD\u4F5C" });
    return;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (e) {
    json3(res, 400, { ok: false, message: `\u8BF7\u6C42\u4F53\u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${e.message}` });
    return;
  }
  if (pathname === "/api/patch") {
    if (!body.patch) {
      json3(res, 400, { ok: false, message: "\u7F3A\u5C11 patch" });
      return;
    }
    const parsed = parsePatch(JSON.stringify(body.patch));
    if (!parsed.patch) {
      json3(res, 422, { ok: false, message: "patch \u975E\u6CD5", findings: parsed.findings });
      return;
    }
    const p = parsed.patch;
    const actor = parseActor(body.actor ?? "human:you");
    if (!actor) {
      json3(res, 400, { ok: false, message: "actor \u5FC5\u987B\u662F human:* \u6216 ai:*" });
      return;
    }
    const docPath2 = findDoc(p.doc);
    if (!docPath2) {
      json3(res, 404, { ok: false, message: `\u627E\u4E0D\u5230\u6587\u6863 ${p.doc} \u5BF9\u5E94\u7684 .cvn.yaml` });
      return;
    }
    const docParsed = parseDocument(readFileSync6(docPath2, "utf8"), docPath2);
    if (!docParsed.doc) {
      json3(res, 422, { ok: false, message: "\u6587\u6863\u89E3\u6790\u5931\u8D25", findings: docParsed.findings });
      return;
    }
    const findings = gatePatch(docParsed.doc, p, { actor });
    if (findings.some((f) => f.severity === "error")) {
      json3(res, 422, { ok: false, message: "\u95E8\u7981\u62D2\u7EDD", findings });
      return;
    }
    const applied = applyPatch(docPath2, p, { by: actor.id });
    if (!applied.ok) {
      json3(res, 422, { ok: false, message: "\u5199\u56DE\u5931\u8D25", findings: applied.findings });
      return;
    }
    json3(res, 200, {
      ok: true,
      rev: applied.newRev,
      applied: applied.applied,
      doc: p.doc
    });
    return;
  }
  const docId = body.edits?.doc;
  if (!docId) {
    json3(res, 400, { ok: false, message: "\u7F3A\u5C11 edits.doc" });
    return;
  }
  const docPath = findDoc(docId);
  if (!docPath) {
    json3(res, 404, { ok: false, message: `\u627E\u4E0D\u5230\u6587\u6863 ${docId} \u5BF9\u5E94\u7684 .cvn.yaml` });
    return;
  }
  const outcome = performEdit({
    docPath,
    editsText: JSON.stringify(body.edits),
    accept: body.accept === true,
    actor: body.edits?.actor ?? "human:you"
  });
  if (!outcome.ok) {
    json3(res, 422, {
      ok: false,
      message: outcome.message ?? "\u7F16\u8F91\u5931\u8D25",
      findings: outcome.findings
    });
    return;
  }
  json3(res, 200, {
    ok: true,
    diff: outcome.diff,
    changed: outcome.changed,
    out: outcome.out,
    backup: outcome.backup,
    rev: outcome.rev
  });
}
function handle(req, res, options, findDoc) {
  const root = resolve3(options.dir);
  const url = new URL(req.url ?? "/", "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("bad request");
    return;
  }
  if (req.method === "POST") {
    if (options.edit && pathname.startsWith("/api/")) {
      void handleEditApi(req, res, options.edit, findDoc, pathname).catch((e) => {
        if (!res.headersSent)
          json3(res, 500, { ok: false, message: e.message });
      });
      return;
    }
    res.writeHead(405, { allow: "GET, HEAD" });
    res.end();
    return;
  }
  if (req.method === "GET" && options.edit && pathname === "/api/rev") {
    void handleEditApi(req, res, options.edit, findDoc, pathname).catch((e) => {
      if (!res.headersSent)
        json3(res, 500, { ok: false, message: e.message });
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { allow: "GET, HEAD" });
    res.end();
    return;
  }
  const isRoot = pathname === "/";
  const rel = isRoot ? "index.html" : pathname.replace(/^\/+/, "");
  let target = resolve3(root, rel);
  if (!(target === root || target.startsWith(root + sep2))) {
    res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
    res.end("forbidden");
    return;
  }
  if (isRoot && options.defaultFile && !existsSync3(target))
    target = resolve3(root, options.defaultFile);
  let file = target;
  let stat;
  try {
    stat = statSync3(file);
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("404 not found");
    return;
  }
  if (stat.isDirectory()) {
    file = join7(target, "index.html");
    if (!existsSync3(file)) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("404 not found");
      return;
    }
    stat = statSync3(file);
  }
  const isHtml = extname(file).toLowerCase() === ".html";
  if (options.edit && isHtml) {
    const html = injectEditScript(readFileSync6(file, "utf8"), options.edit.token);
    res.writeHead(200, {
      "content-type": MIME[".html"],
      "content-length": Buffer.byteLength(html),
      "cache-control": "no-store"
    });
    if (req.method === "HEAD")
      res.end();
    else
      res.end(html);
    return;
  }
  res.writeHead(200, {
    "content-type": MIME[extname(file).toLowerCase()] ?? "application/octet-stream",
    "content-length": stat.size,
    "cache-control": "no-store"
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
}
function startServer(options) {
  const findDoc = options.edit ? makeDocFinder(resolve3(options.edit.root)) : () => null;
  const host = options.host ?? "127.0.0.1";
  const server = createServer((req, res) => handle(req, res, options, findDoc));
  return new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? 4173, host, () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : options.port ?? 4173;
      resolvePromise({
        url: `http://${host}:${port}/`,
        port,
        close: () => new Promise((r) => server.close(() => r()))
      });
    });
  });
}

// packages/cli/src/doctor.ts
import { existsSync as existsSync4, readdirSync as readdirSync4, readFileSync as readFileSync7, statSync as statSync4 } from "node:fs";
import { join as join8, resolve as resolve4, sep as sep3 } from "node:path";
import { spawnSync as spawnSync2 } from "node:child_process";
var TEXT_EXT = /* @__PURE__ */ new Set([
  ".ts",
  ".mjs",
  ".js",
  ".json",
  ".md",
  ".yaml",
  ".yml",
  ".cvn",
  ".txt",
  ".html",
  ".css"
]);
function compareVersions(a, b) {
  const pa = a.replace(/^v/, "").split(".").map((x) => Number.parseInt(x, 10) || 0);
  const pb = b.replace(/^v/, "").split(".").map((x) => Number.parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y)
      return x < y ? -1 : 1;
  }
  return 0;
}
function checkNode(version = process.version) {
  const ok = compareVersions(version, "22.0.0") >= 0;
  return {
    id: "node",
    status: ok ? "ok" : "fail",
    message: `Node ${version}${ok ? "" : "\uFF08\u9700\u8981 >= 22\uFF09"}`,
    fix: ok ? void 0 : "\u5347\u7EA7 Node \u5230 22 \u6216\u66F4\u9AD8"
  };
}
function checkPnpm(cwd) {
  const r = spawnSync2("pnpm", ["--version"], {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32"
  });
  if (r.status !== 0 || !r.stdout.trim()) {
    return {
      id: "pnpm",
      status: "fail",
      message: "\u672A\u627E\u5230 pnpm",
      fix: "corepack enable && corepack prepare pnpm@11 --activate"
    };
  }
  const version = r.stdout.trim().split(/\r?\n/)[0];
  const ok = compareVersions(version, "11.0.0") >= 0;
  return {
    id: "pnpm",
    status: ok ? "ok" : "warn",
    message: `pnpm ${version}${ok ? "" : "\uFF08\u4ED3\u5E93\u6309 pnpm 11 \u9A8C\u8BC1\uFF09"}`,
    fix: ok ? void 0 : "\u5347\u7EA7\u5230 pnpm 11"
  };
}
function checkLockfile(cwd) {
  const ok = existsSync4(join8(cwd, "pnpm-lock.yaml"));
  return {
    id: "lockfile",
    status: ok ? "ok" : "fail",
    message: ok ? "pnpm-lock.yaml \u5B58\u5728" : "\u7F3A\u5C11 pnpm-lock.yaml",
    fix: ok ? void 0 : "\u8FD0\u884C pnpm install \u751F\u6210\u9501\u6587\u4EF6\u5E76\u63D0\u4EA4"
  };
}
function checkWorkspaces(cwd) {
  const dir = join8(cwd, "packages");
  if (!existsSync4(dir)) {
    return { id: "workspaces", status: "fail", message: "\u7F3A\u5C11 packages/ \u76EE\u5F55" };
  }
  const pkgs = readdirSync4(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync4(join8(dir, e.name, "package.json"))).map((e) => e.name);
  if (!existsSync4(join8(cwd, "node_modules", ".pnpm"))) {
    return {
      id: "workspaces",
      status: "warn",
      message: `${pkgs.length} \u4E2A\u5305\uFF0C\u4F46\u4F9D\u8D56\u672A\u5B89\u88C5`,
      fix: "\u8FD0\u884C pnpm install"
    };
  }
  return { id: "workspaces", status: "ok", message: `${pkgs.length} \u4E2A\u5DE5\u4F5C\u533A\u5305\uFF0C\u4F9D\u8D56\u5DF2\u5B89\u88C5` };
}
function checkSchemaJson(path) {
  if (!existsSync4(path)) {
    return { id: "schema", status: "fail", message: "\u7F3A\u5C11 schema/kernel.schema.json" };
  }
  const bytes = readFileSync7(path);
  if (bytes.length >= 3 && bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191) {
    return {
      id: "schema",
      status: "fail",
      message: "kernel.schema.json \u5E26 UTF-8 BOM\uFF08JSON.parse \u4F1A\u5931\u8D25\uFF09",
      fix: "\u4EE5 UTF-8 \u65E0 BOM \u91CD\u5199\u8BE5\u6587\u4EF6"
    };
  }
  try {
    JSON.parse(bytes.toString("utf8"));
  } catch (e) {
    return {
      id: "schema",
      status: "fail",
      message: `kernel.schema.json \u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${e.message}`
    };
  }
  return { id: "schema", status: "ok", message: "kernel.schema.json \u53EF\u89E3\u6790\uFF08\u65E0 BOM\uFF09" };
}
function scanBom(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync4(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git")
        continue;
      const p = join8(dir, entry.name);
      if (entry.isDirectory()) {
        walk(p);
        continue;
      }
      const ext = entry.name.slice(entry.name.lastIndexOf("."));
      if (!TEXT_EXT.has(ext))
        continue;
      const b = readFileSync7(p);
      if (b.length >= 3 && b[0] === 239 && b[1] === 187 && b[2] === 191) {
        const rel = p.startsWith(root + sep3) ? p.slice(root.length + 1) : p;
        out.push(rel.split(sep3).join("/"));
      }
    }
  };
  if (existsSync4(root))
    walk(root);
  return out.sort();
}
function checkBom(cwd) {
  const files = scanBom(cwd);
  return {
    id: "bom",
    status: files.length === 0 ? "ok" : "warn",
    message: files.length === 0 ? "\u6587\u672C\u6587\u4EF6\u65E0 BOM" : `${files.length} \u4E2A\u6587\u672C\u6587\u4EF6\u5E26 BOM`,
    fix: files.length === 0 ? void 0 : `\u53BB BOM\uFF1A${files.slice(0, 5).join(", ")}${files.length > 5 ? " \u2026" : ""}`
  };
}
function checkGit(cwd) {
  const ok = existsSync4(join8(cwd, ".git"));
  return {
    id: "git",
    status: ok ? "ok" : "warn",
    message: ok ? "git \u4ED3\u5E93\u5DF2\u521D\u59CB\u5316" : "\u5C1A\u672A git init\uFF08\u7248\u672C\u5386\u53F2\u4E0E CI \u4E0D\u53EF\u7528\uFF09",
    fix: ok ? void 0 : "git init && git add -A && git commit"
  };
}
function checkAdrDir2(cwd) {
  const dir = join8(cwd, "docs", "design", "adr");
  if (!existsSync4(dir)) {
    return { id: "adr", status: "warn", message: "\u7F3A\u5C11 docs/design/adr/" };
  }
  const count = readdirSync4(dir).filter((f) => f.endsWith(".md") && f !== "README.md").length;
  return { id: "adr", status: count > 0 ? "ok" : "warn", message: `${count} \u6761 ADR` };
}
function checkIndex2(cwd) {
  const indexPath = join8(cwd, "arch", "index.yaml");
  if (!existsSync4(indexPath)) {
    return { id: "index", status: "warn", message: "\u7F3A\u5C11 arch/index.yaml\uFF08FRAS \u7D22\u5F15\uFF09" };
  }
  const findings = checkIndex(cwd, indexPath);
  return {
    id: "index",
    status: findings.length === 0 ? "ok" : "fail",
    message: findings.length === 0 ? "FRAS \u7D22\u5F15\u901A\u8FC7\uFF08I1\u2013I3\uFF09" : `FRAS \u7D22\u5F15\u6709 ${findings.length} \u4E2A\u95EE\u9898`,
    fix: findings.length === 0 ? void 0 : "\u8FD0\u884C pnpm index \u67E5\u770B\u8BE6\u60C5"
  };
}
function checkDist(cwd) {
  const html = join8(cwd, "dist", "covenant.html");
  if (!existsSync4(html)) {
    return {
      id: "dist",
      status: "info",
      message: "\u5C1A\u672A\u6784\u5EFA HTML\uFF08dist/covenant.html \u4E0D\u5B58\u5728\uFF09",
      fix: "pnpm build:html examples -o dist/covenant.html"
    };
  }
  const size = statSync4(html).size;
  return { id: "dist", status: "ok", message: `dist/covenant.html ${Math.round(size / 1024)}KB` };
}
function checkVersions(cwd) {
  const rootPath = join8(cwd, "package.json");
  if (!existsSync4(rootPath)) {
    return { id: "version", status: "fail", message: "\u7F3A\u5C11 package.json" };
  }
  const rootVersion = JSON.parse(readFileSync7(rootPath, "utf8")).version;
  if (!rootVersion) {
    return { id: "version", status: "fail", message: "\u6839 package.json \u7F3A\u5C11 version" };
  }
  const pkgsDir = join8(cwd, "packages");
  const bad = [];
  let count = 0;
  if (existsSync4(pkgsDir)) {
    for (const entry of readdirSync4(pkgsDir, { withFileTypes: true })) {
      if (!entry.isDirectory())
        continue;
      const p = join8(pkgsDir, entry.name, "package.json");
      if (!existsSync4(p))
        continue;
      count++;
      const v = JSON.parse(readFileSync7(p, "utf8")).version;
      if (v !== rootVersion)
        bad.push(`${entry.name}@${v ?? "?"}`);
    }
  }
  return bad.length === 0 ? { id: "version", status: "ok", message: `${rootVersion}\uFF08root + ${count} \u5305\u4E00\u81F4\uFF09` } : { id: "version", status: "fail", message: `\u7248\u672C\u4E0D\u4E00\u81F4\uFF1A${bad.join(", ")}`, fix: "\u7EDF\u4E00\u5230\u6839 package.json \u7684 version" };
}
function runDoctor(cwd = process.cwd()) {
  const root = resolve4(cwd);
  const results = [
    checkNode(),
    checkPnpm(root),
    checkLockfile(root),
    checkVersions(root),
    checkWorkspaces(root),
    checkSchemaJson(join8(root, "schema", "kernel.schema.json")),
    checkIndex2(root),
    checkAdrDir2(root),
    checkBom(root),
    checkGit(root),
    checkDist(root),
    {
      id: "platform",
      status: "info",
      message: `${process.platform}/${process.arch}`
    }
  ];
  return { ok: results.every((r) => r.status !== "fail"), results };
}

// packages/cli/src/index.ts
var VERSION = COVENANT_VERSION;
var EXIT_SERVE = -1;
var EXIT = {
  OK: 0,
  ERROR: 1,
  WARNING_STRICT: 2,
  TOOL_FAILURE: 3,
  GATE_FAILURE: 4
};
function usage() {
  return [
    "covenant \u2014 \u5951\u7EA6\u5F0F\u67B6\u6784\u56FE\u793A\u8BED\u8A00 CLI",
    "",
    "\u7528\u6CD5:",
    "  covenant check <file-or-dir>... [--strict] [--json]",
    "  covenant render <file.cvn.yaml> [-o out.svg]",
    "  covenant build <file-or-dir>... [-o out.html]",
    "  covenant bundle <file-or-dir>... [-o outdir]   \u6253\u6210\u4E00\u6574\u5957\u56FE\uFF08index.html + manifest.json + views/*.svg\uFF09",
    "  covenant apply <doc.cvn.yaml> <patch.json> [--by actor] [--dry-run]",
    "  covenant apply-bundle <all.patches.json> [--root <dir>] [--by actor] [--dry-run]",
    "  covenant patch-check <doc.cvn.yaml> <patch.json> [--actor human:|ai:] [--json]",
    "  covenant diff <a.cvn.yaml> <b.cvn.yaml> [--json]",
    "  covenant index [--write] [--json]",
    "  covenant ai brief <doc> [--json]",
    "  covenant ai annotate <doc> --target <id> --title <t> [--body ...] [--actor ai:name] [-o patch.json]",
    "  covenant adr [dir] [--json]",
    "  covenant serve [dir] [--port 4173] [--host 127.0.0.1]",
    "  covenant edit <doc> <edits.json> [--out <file>] [--diff] [--accept] [--actor human:you]",
    "  covenant doctor [--json]",
    "",
    "\u9000\u51FA\u7801: 0 \u901A\u8FC7 / 1 \u6709 error / 2 \u4EC5 warning \u4E14 --strict / 3 \u5DE5\u5177\u5931\u8D25 / 4 \u95E8\u7981\u81EA\u8EAB\u5F02\u5E38"
  ].join("\n");
}
function collectFiles(target) {
  const abs = resolve5(target);
  const st = statSync5(abs);
  if (st.isFile())
    return [abs];
  if (!st.isDirectory())
    return [];
  const out = [];
  for (const entry of readdirSync5(abs, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith("."))
      continue;
    const child = join9(abs, entry.name);
    if (entry.isDirectory())
      out.push(...collectFiles(child));
    else if (entry.name.endsWith(".cvn.yaml") || entry.name.endsWith(".cvn")) {
      out.push(child);
    }
  }
  return out;
}
function renderFinding(f) {
  const where = f.elementId ? ` ${f.elementId}` : "";
  const lines = [`  ${f.severity.toUpperCase().padEnd(5)} ${f.level} ${f.code}${where}  ${f.message}`];
  if (f.fixHint)
    lines.push(`  ${" ".repeat(5)}fix: ${f.fixHint}`);
  return lines.join("\n");
}
function loadDoc(file) {
  const text = readFileSync8(file, "utf8");
  const parsed = parseDocument(text, file);
  if (!parsed.doc)
    return { findings: parsed.findings };
  return { doc: parsed.doc, findings: [...parsed.findings, ...checkDocument(parsed.doc, file)] };
}
function cmdCheck(args, flags) {
  let files;
  try {
    files = [...new Set(args.flatMap(collectFiles))].sort();
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u76EE\u6807: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  if (files.length === 0) {
    console.error("gate/config: \u626B\u63CF\u5230 0 \u4E2A .cvn.yaml \u6587\u4EF6\uFF08\u8DEF\u5F84\u9519\u8BEF\u6216\u95E8\u7981\u914D\u7F6E\u5F02\u5E38\uFF09");
    return EXIT.GATE_FAILURE;
  }
  let errors = 0;
  let warnings = 0;
  const report = [];
  const evidence = { elements: 0, elementTotal: 0, relations: 0, relationTotal: 0, docs: 0 };
  for (const file of files) {
    const display = relative3(process.cwd(), file) || file;
    let loaded;
    try {
      loaded = loadDoc(file);
    } catch (e) {
      console.error(`\u8BFB\u53D6\u5931\u8D25 ${display}: ${e.message}`);
      return EXIT.TOOL_FAILURE;
    }
    const findings = loaded.findings;
    report.push({ file: display, findings });
    if (loaded.doc) {
      const els = loaded.doc.elements ?? [];
      const rels = loaded.doc.relations ?? [];
      const elWithEvidence = els.filter((el) => (el.evidence ?? []).length > 0).length;
      const relWithEvidence = rels.filter((rel) => (rel.evidence ?? []).length > 0).length;
      evidence.elements += elWithEvidence;
      evidence.elementTotal += els.length;
      evidence.relations += relWithEvidence;
      evidence.relationTotal += rels.length;
      if (elWithEvidence + relWithEvidence > 0)
        evidence.docs += 1;
    }
    for (const f of findings) {
      if (f.severity === "error")
        errors++;
      else if (f.severity === "warning")
        warnings++;
    }
  }
  if (flags.json) {
    console.log(
      JSON.stringify({ version: VERSION, scanned: files.length, errors, warnings, evidence, report }, null, 2)
    );
  } else {
    console.log(`covenant check v${VERSION}`);
    console.log(`scanned: ${files.length} file${files.length === 1 ? "" : "s"}`);
    for (const { file, findings } of report) {
      if (findings.length === 0) {
        console.log(`  OK    ${file}`);
        continue;
      }
      console.log(`  ${file}`);
      for (const f of findings)
        console.log(renderFinding(f));
    }
    console.log(`result: ${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}`);
    console.log(
      `evidence: ${evidence.elements}/${evidence.elementTotal} elements, ${evidence.relations}/${evidence.relationTotal} relations (docs: ${evidence.docs})`
    );
  }
  if (errors > 0)
    return EXIT.ERROR;
  if (warnings > 0 && flags.strict)
    return EXIT.WARNING_STRICT;
  return EXIT.OK;
}
function cmdRender(args, out, viewId) {
  const input = args[0];
  if (!input) {
    console.error("render \u9700\u8981\u8F93\u5165\u6587\u4EF6\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const file = resolve5(input);
  let doc;
  let findings;
  try {
    const loaded = loadDoc(file);
    findings = loaded.findings;
    if (!loaded.doc) {
      for (const f of findings)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    doc = loaded.doc;
  } catch (e) {
    console.error(`\u8BFB\u53D6\u5931\u8D25 ${input}: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const errors = findings.filter((f) => f.severity === "error");
  if (errors.length > 0) {
    console.error("\u62D2\u7EDD\u6E32\u67D3\uFF1A\u5148\u4FEE\u6B63\u4EE5\u4E0B\u6821\u9A8C\u9519\u8BEF");
    for (const f of errors)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  const views = doc.views ?? [];
  const view = viewId ? views.find((v) => v.id === viewId) : views[0];
  if (viewId && !view) {
    console.error(`\u627E\u4E0D\u5230\u89C6\u56FE "${viewId}"\uFF08\u53EF\u7528\uFF1A${views.map((v) => v.id).join(", ") || "\u65E0"}\uFF09`);
    return EXIT.TOOL_FAILURE;
  }
  const selection = selectView(doc, view);
  const result = layout(doc, {
    direction: view?.layout?.direction,
    rankGap: view?.layout?.spacing?.rank,
    nodeGap: view?.layout?.spacing?.node,
    pins: view?.layout?.pins,
    includeIds: selection.elementIds,
    includeRelationIds: selection.relationIds
  });
  const svg = renderSvg(doc, result, { title: view?.title ?? doc.meta?.title, view });
  const outPath = out ? resolve5(out) : file.replace(/\.cvn(\.yaml)?$/, ".svg");
  mkdirSync3(dirname4(outPath), { recursive: true });
  writeFileSync4(outPath, svg, "utf8");
  console.log(
    `rendered ${relative3(process.cwd(), outPath)}  (${svg.length} bytes, ${result.width}\xD7${result.height}, ${Object.keys(result.nodes).length} nodes, ${result.edges.length} edges)`
  );
  return EXIT.OK;
}
function cmdBuild(args, out) {
  if (args.length === 0) {
    console.error("build \u9700\u8981\u76EE\u6807\u76EE\u5F55\u6216\u6587\u4EF6\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  let files;
  try {
    files = [...new Set(args.flatMap(collectFiles))].sort();
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u76EE\u6807: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  if (files.length === 0) {
    console.error("build: \u6CA1\u6709\u627E\u5230 .cvn.yaml \u6587\u4EF6");
    return EXIT.GATE_FAILURE;
  }
  const views = [];
  for (const file of files) {
    const display = relative3(process.cwd(), file) || file;
    let loaded;
    try {
      loaded = loadDoc(file);
    } catch (e) {
      console.error(`\u8BFB\u53D6\u5931\u8D25 ${display}: ${e.message}`);
      return EXIT.TOOL_FAILURE;
    }
    const errors = loaded.findings.filter((f) => f.severity === "error");
    if (!loaded.doc || errors.length > 0) {
      console.error(`\u62D2\u7EDD\u6784\u5EFA ${display}\uFF1A\u5148\u4FEE\u6B63\u6821\u9A8C\u9519\u8BEF`);
      for (const f of errors)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    const docViews = loaded.doc.views ?? [];
    const effectiveViews = docViews.length > 0 ? docViews : [void 0];
    for (const v of effectiveViews) {
      const selection = selectView(loaded.doc, v);
      const result = layout(loaded.doc, {
        direction: v?.layout?.direction,
        rankGap: v?.layout?.spacing?.rank,
        nodeGap: v?.layout?.spacing?.node,
        pins: v?.layout?.pins,
        includeIds: selection.elementIds,
        includeRelationIds: selection.relationIds
      });
      views.push({
        doc: loaded.doc,
        viewId: v?.id,
        viewTitle: v?.title,
        svg: renderSvg(loaded.doc, result, {
          title: v?.title ?? loaded.doc.meta?.title,
          view: v,
          // 与 cmdRender/cmdBundle 一致：preset（如 junction）必须随视图传入
          showBadges: false
          // 角标由浏览器端统一绘制（含新加的批注）
        }),
        layout: result
      });
    }
  }
  const html = renderHtml(views, { title: views[0]?.doc.meta?.title });
  const outPath = resolve5(out ?? "dist/covenant.html");
  mkdirSync3(dirname4(outPath), { recursive: true });
  writeFileSync4(outPath, html, "utf8");
  console.log(
    `built ${relative3(process.cwd(), outPath)}  (${views.length} docs, ${(html.length / 1024).toFixed(1)} KB)`
  );
  return EXIT.OK;
}
function cmdBundle(args, out) {
  if (args.length === 0) {
    console.error("bundle \u9700\u8981\u76EE\u6807\u76EE\u5F55\u6216\u6587\u4EF6\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  let files;
  try {
    files = [...new Set(args.flatMap(collectFiles))].sort();
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u76EE\u6807: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  if (files.length === 0) {
    console.error("bundle: \u6CA1\u6709\u627E\u5230 .cvn.yaml \u6587\u4EF6");
    return EXIT.GATE_FAILURE;
  }
  const outDir = resolve5(out ?? "dist/site");
  mkdirSync3(resolve5(outDir, "views"), { recursive: true });
  const docs = [];
  const views = [];
  for (const file of files) {
    const display = relative3(process.cwd(), file) || file;
    let loaded;
    try {
      loaded = loadDoc(file);
    } catch (e) {
      console.error(`\u8BFB\u53D6\u5931\u8D25 ${display}: ${e.message}`);
      return EXIT.TOOL_FAILURE;
    }
    const errors = loaded.findings.filter((f) => f.severity === "error");
    if (!loaded.doc || errors.length > 0) {
      console.error(`\u62D2\u7EDD\u6253\u5305 ${display}\uFF1A\u5148\u4FEE\u6B63\u6821\u9A8C\u9519\u8BEF`);
      for (const f of errors)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    const doc = loaded.doc;
    const docViews = doc.views ?? [];
    for (const v of docViews.length > 0 ? docViews : [void 0]) {
      const selection = selectView(doc, v);
      const result = layout(doc, {
        direction: v?.layout?.direction,
        rankGap: v?.layout?.spacing?.rank,
        nodeGap: v?.layout?.spacing?.node,
        pins: v?.layout?.pins,
        includeIds: selection.elementIds,
        includeRelationIds: selection.relationIds
      });
      const svg = renderSvg(doc, result, {
        title: v?.title ?? doc.meta?.title,
        view: v,
        showBadges: false
      });
      views.push({ doc, viewId: v?.id, viewTitle: v?.title, svg, layout: result });
      const safe = `${doc.id}${v?.id ? "." + v.id : ""}`.replace(/[^a-zA-Z0-9._-]+/g, "-");
      writeFileSync4(resolve5(outDir, "views", `${safe}.svg`), svg, "utf8");
      docs.push({
        id: doc.id,
        viewId: v?.id,
        title: v?.title ?? doc.meta?.title ?? doc.id,
        svg: `views/${safe}.svg`,
        annotations: (doc.annotations ?? []).map((a) => ({
          id: a.id,
          status: a.status,
          severity: a.severity,
          type: a.type,
          title: a.title,
          body: a.body ?? "",
          author: a.author,
          target: a.target
        }))
      });
    }
  }
  const html = renderHtml(views, { title: views[0]?.doc.meta?.title });
  writeFileSync4(resolve5(outDir, "index.html"), html, "utf8");
  writeFileSync4(
    resolve5(outDir, "manifest.json"),
    JSON.stringify({ version: 3, generatedAt: (/* @__PURE__ */ new Date()).toISOString(), entries: docs }, null, 2),
    "utf8"
  );
  writeFileSync4(
    resolve5(outDir, "annotations.json"),
    JSON.stringify(docs.map((d) => ({ doc: d.id, view: d.viewId, annotations: d.annotations })), null, 2),
    "utf8"
  );
  console.log(
    `bundled ${relative3(process.cwd(), outDir)}  (${views.length} views; index.html=\u4E3B\u67E5\u770B\u5668\u540C\u6B3E + views/*.svg + manifest/annotations)`
  );
  return EXIT.OK;
}
function cmdApply(args, by, dryRun) {
  const [docArg, patchArg] = args;
  if (!docArg || !patchArg) {
    console.error("apply \u9700\u8981 <doc.cvn.yaml> <patch.json>\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const docPath = resolve5(docArg);
  const patchPath = resolve5(patchArg);
  let patchText;
  try {
    patchText = readFileSync8(patchPath, "utf8");
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u8865\u4E01: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const parsed = parsePatch(patchText, patchPath);
  if (!parsed.patch) {
    for (const f of parsed.findings)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  const actorRaw = by ?? "human:you";
  const actor = parseActor(actorRaw);
  if (!actor) {
    console.error(`--by \u5FC5\u987B\u662F human:<id> \u6216 ai:<name>\uFF0C\u5B9E\u9645 "${actorRaw}"`);
    return EXIT.TOOL_FAILURE;
  }
  let docForGate;
  try {
    const docParsed = parseDocument(readFileSync8(docPath, "utf8"), docPath);
    if (!docParsed.doc) {
      for (const f of docParsed.findings)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    docForGate = docParsed.doc;
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u6587\u6863: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const gateFindings = gatePatch(docForGate, parsed.patch, { actor });
  if (gateFindings.length > 0) {
    console.error("\u8865\u4E01\u672A\u901A\u8FC7\u95E8\u7981\uFF0C\u62D2\u7EDD\u5E94\u7528\uFF08\u672A\u5199\u5165\u4EFB\u4F55\u6587\u4EF6\uFF09");
    for (const f of gateFindings)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  const result = applyPatch(docPath, parsed.patch, {
    by: actorRaw,
    dryRun: Boolean(dryRun)
  });
  if (!result.ok) {
    for (const f of result.findings)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  for (const f of result.findings) {
    if (f.severity !== "error")
      console.log(renderFinding(f));
  }
  console.log(
    `${dryRun ? "[dry-run] \u5C06\u5E94\u7528" : "applied"} ${result.applied} annotation(s) \u2192 ${relative3(process.cwd(), docPath)}  (rev ${parsed.patch.base_rev} \u2192 ${result.newRev})`
  );
  if (dryRun)
    console.log("dry-run\uFF1A\u672A\u5199\u5165\u78C1\u76D8");
  return EXIT.OK;
}
function cmdApplyBundle(bundleArg, rootArg, by, dryRun) {
  if (!bundleArg) {
    console.error("apply-bundle \u9700\u8981 <all.patches.json> [--root <dir>]\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const bundlePath = resolve5(bundleArg);
  let data;
  try {
    data = JSON.parse(readFileSync8(bundlePath, "utf8"));
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6/\u89E3\u6790 bundle: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const patches = Array.isArray(data.patches) ? data.patches : [];
  if (patches.length === 0) {
    console.error("bundle \u91CC\u6CA1\u6709 patches");
    return EXIT.ERROR;
  }
  const actorRaw = by ?? "human:you";
  const actor = parseActor(actorRaw);
  if (!actor) {
    console.error(`--by \u5FC5\u987B\u662F human:<id> \u6216 ai:<name>\uFF0C\u5B9E\u9645 "${actorRaw}"`);
    return EXIT.TOOL_FAILURE;
  }
  const root = resolve5(rootArg ?? ".");
  const files = collectFiles(root);
  const idToPath = /* @__PURE__ */ new Map();
  for (const f of files) {
    const parsed = parseDocument(readFileSync8(f, "utf8"), f);
    if (parsed.doc?.id)
      idToPath.set(parsed.doc.id, f);
  }
  let okCount = 0;
  const failed = [];
  for (const patch of patches) {
    const docPath = idToPath.get(patch.doc);
    if (!docPath) {
      console.error(`\u8DF3\u8FC7 ${patch.doc}\uFF1A\u5728 ${root} \u4E0B\u627E\u4E0D\u5230\u8BE5 id \u7684 .cvn.yaml`);
      failed.push(patch.doc);
      continue;
    }
    const docParsed = parseDocument(readFileSync8(docPath, "utf8"), docPath);
    if (!docParsed.doc) {
      console.error(`\u8DF3\u8FC7 ${patch.doc}\uFF1A\u6587\u6863\u89E3\u6790\u5931\u8D25`);
      for (const f of docParsed.findings)
        console.error(renderFinding(f));
      failed.push(patch.doc);
      continue;
    }
    const gateFindings = gatePatch(docParsed.doc, patch, { actor });
    if (gateFindings.length > 0) {
      console.error(`\u8DF3\u8FC7 ${patch.doc}\uFF1A\u95E8\u7981\u62D2\u7EDD`);
      for (const f of gateFindings)
        console.error(renderFinding(f));
      failed.push(patch.doc);
      continue;
    }
    const result = applyPatch(docPath, patch, { by: actorRaw, dryRun: Boolean(dryRun) });
    if (!result.ok) {
      console.error(`\u8DF3\u8FC7 ${patch.doc}\uFF1A\u5199\u56DE\u5931\u8D25`);
      for (const f of result.findings)
        console.error(renderFinding(f));
      failed.push(patch.doc);
      continue;
    }
    okCount++;
    console.log(
      `${dryRun ? "[dry-run] \u5C06\u5E94\u7528" : "applied"} ${result.applied} op(s) \u2192 ${relative3(process.cwd(), docPath)}  (rev ${patch.base_rev} \u2192 ${result.newRev})`
    );
  }
  console.log(`
bundle \u6C47\u603B\uFF1A\u6210\u529F ${okCount} / ${patches.length}${failed.length ? `\uFF0C\u5931\u8D25 ${failed.length}\uFF08${failed.join(", ")}\uFF09` : ""}`);
  if (dryRun)
    console.log("dry-run\uFF1A\u672A\u5199\u5165\u78C1\u76D8");
  return failed.length === 0 ? EXIT.OK : EXIT.ERROR;
}
function cmdPatchCheck(args, actorRaw, jsonOut) {
  const [docArg, patchArg] = args;
  if (!docArg || !patchArg) {
    console.error("patch-check \u9700\u8981 <doc.cvn.yaml> <patch.json>\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const docPath = resolve5(docArg);
  const patchPath = resolve5(patchArg);
  let docText;
  let patchText;
  try {
    docText = readFileSync8(docPath, "utf8");
    patchText = readFileSync8(patchPath, "utf8");
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u8F93\u5165: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const parsedDoc = parseDocument(docText, docPath);
  if (!parsedDoc.doc) {
    for (const f of parsedDoc.findings)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  const parsedPatch = parsePatch(patchText, patchPath);
  if (!parsedPatch.patch) {
    for (const f of parsedPatch.findings)
      console.error(renderFinding(f));
    return EXIT.ERROR;
  }
  const raw = actorRaw ?? "human:you";
  const actor = parseActor(raw);
  if (!actor) {
    console.error(`--actor \u5FC5\u987B\u662F human:<id> \u6216 ai:<name>\uFF0C\u5B9E\u9645 "${raw}"`);
    return EXIT.TOOL_FAILURE;
  }
  const findings = gatePatch(parsedDoc.doc, parsedPatch.patch, { actor });
  if (jsonOut) {
    console.log(
      JSON.stringify(
        {
          ok: findings.length === 0,
          actor: raw,
          doc: parsedDoc.doc.id,
          base_rev: parsedPatch.patch.base_rev,
          findings
        },
        null,
        2
      )
    );
  } else {
    console.log(
      `covenant patch-check  actor=${raw}  doc=${parsedDoc.doc.id}  base_rev=${parsedPatch.patch.base_rev}`
    );
    for (const f of findings)
      console.log(renderFinding(f));
    console.log(
      findings.length === 0 ? "gate: PASS" : `gate: FAIL\uFF08${findings.length} \u4E2A\u95EE\u9898\uFF0C\u672A\u5199\u5165\u4EFB\u4F55\u6587\u4EF6\uFF09`
    );
  }
  return findings.length === 0 ? EXIT.OK : EXIT.ERROR;
}
function cmdDiff(args, jsonOut) {
  const [aArg, bArg] = args;
  if (!aArg || !bArg) {
    console.error("diff \u9700\u8981 <a.cvn.yaml> <b.cvn.yaml>\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const load2 = (p) => {
    const abs = resolve5(p);
    const parsed = parseDocument(readFileSync8(abs, "utf8"), abs);
    if (!parsed.doc) {
      throw new Error(parsed.findings.map((f) => f.message).join("; "));
    }
    return parsed.doc;
  };
  let left;
  let right;
  try {
    left = load2(aArg);
    right = load2(bArg);
  } catch (e) {
    console.error(`\u65E0\u6CD5\u89E3\u6790\u8F93\u5165: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const result = diffDocs(left, right);
  if (jsonOut) {
    console.log(
      JSON.stringify({ left: left.id, right: right.id, ...result }, null, 2)
    );
  } else {
    console.log(formatDiff(result, relative3(process.cwd(), resolve5(aArg)), relative3(process.cwd(), resolve5(bArg))));
  }
  return result.needsApproval ? EXIT.ERROR : EXIT.OK;
}
function cmdIndex(jsonOut, write) {
  const root = process.cwd();
  const indexPath = join9(root, "arch", "index.yaml");
  if (write) {
    const r = writeIndex(root, indexPath);
    console.log(`index: \u66F4\u65B0 ${r.updated} \u6761 source_sha256`);
    if (r.missing.length > 0) {
      console.log(`\u4ECD\u7F3A ${r.missing.length} \u6761\u6761\u76EE\uFF08F/R/A/S \u9700\u4EBA\u5DE5/Agent \u64B0\u5199\uFF09\uFF1A`);
      for (const m of r.missing)
        console.log(`  missing: ${m}`);
      return EXIT.ERROR;
    }
    return EXIT.OK;
  }
  const findings = checkIndex(root, indexPath);
  if (jsonOut) {
    console.log(JSON.stringify({ ok: findings.length === 0, findings }, null, 2));
  } else if (findings.length === 0) {
    console.log("index: PASS\uFF08I1\u2013I3 \u5168\u90E8\u901A\u8FC7\uFF09");
  } else {
    for (const f of findings)
      console.log(renderFinding(f));
    console.log(`index: FAIL\uFF08${findings.length} \u4E2A\u95EE\u9898\uFF09`);
  }
  return findings.length === 0 ? EXIT.OK : EXIT.ERROR;
}
function cmdAi(args, flags) {
  const [sub, docArg] = args;
  if (!sub || !docArg) {
    console.error("ai \u9700\u8981\u5B50\u547D\u4EE4\u4E0E\u6587\u6863\uFF08brief | annotate\uFF09\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  let doc;
  try {
    const parsed = parseDocument(readFileSync8(resolve5(docArg), "utf8"), docArg);
    if (!parsed.doc) {
      for (const f of parsed.findings)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    doc = parsed.doc;
  } catch (e) {
    console.error(`\u8BFB\u53D6\u5931\u8D25 ${docArg}: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  if (sub === "brief") {
    const brief = buildBrief(doc);
    console.log(flags.json ? JSON.stringify(brief, null, 2) : formatBrief(brief));
    return EXIT.OK;
  }
  if (sub === "annotate") {
    if (!flags.target || !flags.title) {
      console.error("annotate \u9700\u8981 --target <id> \u4E0E --title <\u6587\u5B57>");
      return EXIT.TOOL_FAILURE;
    }
    const actor = flags.actor ?? "ai:claude";
    const r = buildAnnotationPatch({
      doc,
      actor,
      targetId: flags.target,
      title: flags.title,
      body: flags.body,
      type: flags.aiType,
      severity: flags.aiSeverity,
      intent: flags.intent
    });
    if (!r.patch) {
      for (const f of r.findings)
        console.error(renderFinding(f));
      return EXIT.ERROR;
    }
    const out = resolve5(flags.out ?? `dist/${doc.id.replace(/\//g, "-")}-ai.patch.json`);
    mkdirSync3(dirname4(out), { recursive: true });
    writeFileSync4(out, `${JSON.stringify(r.patch, null, 2)}
`, "utf8");
    console.log(
      `drafted patch \u2192 ${relative3(process.cwd(), out)}  (target=${r.targetKind}/${flags.target}, base_rev=${r.patch.base_rev})`
    );
    return EXIT.OK;
  }
  console.error(`\u672A\u77E5 ai \u5B50\u547D\u4EE4: ${sub}
`);
  console.error(usage());
  return EXIT.TOOL_FAILURE;
}
function cmdAdr(args, jsonOut) {
  const dir = args[0] ?? "docs/design/adr";
  const result = checkAdrDir(resolve5(dir));
  const docs = [];
  for (const target of ["arch", "examples"]) {
    try {
      for (const file of collectFiles(target)) {
        const loaded = loadDoc(file);
        if (loaded.doc)
          docs.push(loaded.doc);
      }
    } catch {
    }
  }
  const refs = collectAdrRefs(docs);
  const unreferenced = checkAcceptedAdrReferenced(result.records, refs);
  const findings = [...result.findings, ...unreferenced];
  if (jsonOut) {
    console.log(
      JSON.stringify({ ok: findings.length === 0, count: result.records.length, findings }, null, 2)
    );
    return findings.length === 0 ? EXIT.OK : EXIT.ERROR;
  }
  for (const r of result.records) {
    const errs = r.findings.filter((f) => f.severity === "error");
    if (errs.length === 0) {
      console.log(`  OK    ${relative3(process.cwd(), r.file)}`);
    } else {
      for (const f of errs)
        console.log(renderFinding(f));
    }
  }
  for (const f of unreferenced)
    console.log(renderFinding(f));
  console.log(
    findings.length === 0 ? `adr: PASS\uFF08${result.records.length} \u6761\uFF09` : `adr: FAIL\uFF08${findings.length} \u4E2A\u95EE\u9898\uFF09`
  );
  return findings.length === 0 ? EXIT.OK : EXIT.ERROR;
}
async function cmdServe(args, opts) {
  const target = resolve5(args[0] ?? "dist");
  if (!existsSync5(target)) {
    console.error(`\u8DEF\u5F84\u4E0D\u5B58\u5728\uFF1A${target}`);
    console.error("\u5148\u6784\u5EFA\u4EA7\u7269\uFF1Apnpm build:html examples -o dist/covenant.html");
    return EXIT.TOOL_FAILURE;
  }
  const isFile = statSync5(target).isFile();
  const dir = isFile ? dirname4(target) : target;
  let defaultFile;
  if (isFile) {
    defaultFile = relative3(dir, target);
  } else if (!existsSync5(join9(dir, "index.html"))) {
    const htmls = readdirSync5(dir).filter((f) => f.endsWith(".html")).sort();
    if (htmls.includes("covenant.html"))
      defaultFile = "covenant.html";
    else if (htmls.length === 1)
      defaultFile = htmls[0];
    else if (htmls.length > 1) {
      console.log(`\u63D0\u793A: ${dir} \u6709\u591A\u4E2A HTML\uFF0C\u9ED8\u8BA4\u5165\u53E3\u672A\u786E\u5B9A\uFF1B\u53EF\u7528 "covenant serve <\u6587\u4EF6>" \u6307\u5B9A\u3002`);
    }
  }
  if (opts.port !== void 0 && (!Number.isInteger(opts.port) || opts.port <= 0)) {
    console.error(`--port \u5FC5\u987B\u662F\u6B63\u6574\u6570\uFF08\u6536\u5230 ${String(opts.port)}\uFF09`);
    return EXIT.TOOL_FAILURE;
  }
  const token = opts.edit ? randomBytes2(18).toString("hex") : void 0;
  try {
    const handle2 = await startServer({
      dir,
      defaultFile,
      host: opts.host,
      port: opts.port ?? 4173,
      edit: token ? { token, root: process.cwd() } : void 0
    });
    console.log(`covenant serve \u2192 ${handle2.url}`);
    console.log(`  root: ${dir}${defaultFile ? `  (entry: ${defaultFile})` : ""}`);
    if (token) {
      console.log("  \u7F16\u8F91\u6001\u5DF2\u5F00\u542F\uFF1A\u9875\u9762\u53EF\u300C\u9884\u89C8\u5E76\u5199\u56DE\u300D\uFF08human-only\uFF0C\u5199\u56DE\u524D\u5148\u770B diff\uFF09");
      console.log("  \u5B89\u5168\uFF1A\u4EC5\u672C\u673A\uFF1Btoken \u5DF2\u6CE8\u5165\u9875\u9762\uFF1B\u5199\u56DE\u81EA\u52A8\u5907\u4EFD\u5230 .audit/\uFF1BCtrl+C \u7ED3\u675F");
    } else {
      console.log("  \u53EA\u8BFB\u6258\u7BA1\uFF1BCtrl+C \u505C\u6B62");
    }
    if (opts.open)
      openBrowser(handle2.url);
    process.on("SIGINT", () => {
      void handle2.close().then(() => process.exit(EXIT.OK));
    });
    return EXIT.OK;
  } catch (e) {
    console.error(`\u65E0\u6CD5\u542F\u52A8\u670D\u52A1: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
}
function openBrowser(url) {
  const cmd = process.platform === "win32" ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
  } catch {
    console.log(`\uFF08\u65E0\u6CD5\u81EA\u52A8\u6253\u5F00\u6D4F\u89C8\u5668\uFF0C\u8BF7\u624B\u52A8\u8BBF\u95EE ${url}\uFF09`);
  }
}
function cmdDoctor(jsonOut) {
  const report = runDoctor(process.cwd());
  if (jsonOut) {
    console.log(JSON.stringify(report, null, 2));
    return report.ok ? EXIT.OK : EXIT.ERROR;
  }
  for (const r of report.results) {
    console.log(`  ${r.status.toUpperCase().padEnd(4)} ${r.id.padEnd(11)} ${r.message}`);
    if (r.fix)
      console.log(`         fix: ${r.fix}`);
  }
  const fails = report.results.filter((r) => r.status === "fail").length;
  const warns = report.results.filter((r) => r.status === "warn").length;
  console.log(
    `doctor: ${report.ok ? "PASS" : "FAIL"}\uFF08${report.results.length} \u9879\uFF0C${fails} fail / ${warns} warn\uFF09`
  );
  return report.ok ? EXIT.OK : EXIT.ERROR;
}
function cmdEdit(args, flags) {
  const [docArg, editsArg] = args;
  if (!docArg || !editsArg) {
    console.error("edit \u9700\u8981 <doc.cvn.yaml> <edits.json>\n");
    console.error(usage());
    return EXIT.TOOL_FAILURE;
  }
  const editsPath = resolve5(editsArg);
  let editsText;
  try {
    editsText = readFileSync8(editsPath, "utf8");
  } catch (e) {
    console.error(`\u65E0\u6CD5\u8BFB\u53D6\u7F16\u8F91\u6587\u4EF6: ${e.message}`);
    return EXIT.TOOL_FAILURE;
  }
  const result = performEdit({
    docPath: docArg,
    editsText,
    accept: flags.accept,
    actor: flags.actor,
    outPath: flags.out
  });
  if (!result.ok) {
    for (const f of result.findings)
      console.error(renderFinding(f));
    console.error(result.message ?? "\u7F16\u8F91\u5931\u8D25");
    return EXIT.ERROR;
  }
  if (flags.diff)
    console.log(result.diff || "\uFF08\u65E0\u5DEE\u5F02\uFF09");
  if (flags.accept) {
    console.log(`edited ${relative3(process.cwd(), resolve5(docArg))}  rev \u2192 ${result.rev}  backup: ${relative3(process.cwd(), result.backup)}`);
  } else {
    console.log(`wrote ${relative3(process.cwd(), result.out)}  changed=${result.changed}`);
    console.log("\u539F\u6587\u4EF6\u672A\u4FEE\u6539\u3002\u5BA1\u67E5 diff \u540E\u5408\u5165\uFF1A");
    console.log(`  covenant edit ${docArg} ${editsArg} --accept`);
  }
  return EXIT.OK;
}
function main() {
  const command = process.argv[2] ?? "";
  const rest = process.argv.slice(3);
  if (!command || command === "--help" || command === "-h") {
    console.log(usage());
    return command ? EXIT.OK : EXIT.TOOL_FAILURE;
  }
  const positional = [];
  let strict = false;
  let json4 = false;
  let out;
  let rootDir;
  let by;
  let actor;
  let viewId;
  let writeIndexFlag = false;
  let dryRun = false;
  let editDiff = false;
  let editAccept = false;
  let serveEdit = false;
  let serveOpen = false;
  let servePort;
  let serveHost;
  let aiTarget;
  let aiTitle;
  let aiBody;
  let aiType;
  let aiSeverity;
  let aiIntent;
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--strict")
      strict = true;
    else if (arg === "--json")
      json4 = true;
    else if (arg === "--dry-run")
      dryRun = true;
    else if (arg === "--write")
      writeIndexFlag = true;
    else if (arg === "-o" || arg === "--out")
      out = rest[++i];
    else if (arg === "--root")
      rootDir = rest[++i];
    else if (arg === "--by")
      by = rest[++i];
    else if (arg === "--actor")
      actor = rest[++i];
    else if (arg === "--view")
      viewId = rest[++i];
    else if (arg === "--diff")
      editDiff = true;
    else if (arg === "--accept")
      editAccept = true;
    else if (arg === "--edit")
      serveEdit = true;
    else if (arg === "--open")
      serveOpen = true;
    else if (arg === "--port")
      servePort = Number(rest[++i]);
    else if (arg === "--host")
      serveHost = rest[++i];
    else if (arg === "--target")
      aiTarget = rest[++i];
    else if (arg === "--title")
      aiTitle = rest[++i];
    else if (arg === "--body")
      aiBody = rest[++i];
    else if (arg === "--type")
      aiType = rest[++i];
    else if (arg === "--severity")
      aiSeverity = rest[++i];
    else if (arg === "--intent")
      aiIntent = rest[++i];
    else if (arg.startsWith("-")) {
      console.error(`\u672A\u77E5\u53C2\u6570: ${arg}`);
      return EXIT.TOOL_FAILURE;
    } else
      positional.push(arg);
  }
  switch (command) {
    case "check":
      return cmdCheck(positional, { strict, json: json4 });
    case "render":
      return cmdRender(positional, out, viewId);
    case "build":
      return cmdBuild(positional, out);
    case "bundle":
      return cmdBundle(positional, out);
    case "apply":
      return cmdApply(positional, by, dryRun);
    case "apply-bundle":
      return cmdApplyBundle(positional[0], rootDir, by, dryRun);
    case "patch-check":
      return cmdPatchCheck(positional, actor, json4);
    case "diff":
      return cmdDiff(positional, json4);
    case "index":
      return cmdIndex(json4, writeIndexFlag);
    case "adr":
      return cmdAdr(positional, json4);
    case "edit":
      return cmdEdit(positional, { actor, out, diff: editDiff, accept: editAccept });
    case "doctor":
      return cmdDoctor(json4);
    case "serve":
      void cmdServe(positional, { host: serveHost, port: servePort, edit: serveEdit, open: serveOpen }).then((code) => {
        if (code !== EXIT.OK)
          process.exit(code);
      });
      return EXIT_SERVE;
    case "ai":
      return cmdAi(positional, {
        target: aiTarget,
        title: aiTitle,
        body: aiBody,
        aiType,
        aiSeverity,
        intent: aiIntent,
        actor,
        out,
        json: json4
      });
    default:
      console.error(`\u672A\u77E5\u547D\u4EE4: ${command}
`);
      console.error(usage());
      return EXIT.TOOL_FAILURE;
  }
}
var exitCode = main();
if (exitCode !== EXIT_SERVE)
  process.exit(exitCode);
