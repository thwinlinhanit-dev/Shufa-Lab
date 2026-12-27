/**
 * Safe recursive-descent mathematical expression parser and evaluator.
 * Strictly zero eval() or new Function(). Only whitelisted math tokens and identifiers.
 */

type TokenType =
  | 'number'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma';

interface Token {
  type: TokenType;
  value: string;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  tau: Math.PI * 2,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (a) => Math.sin(a),
  cos: (a) => Math.cos(a),
  tan: (a) => Math.tan(a),
  asin: (a) => Math.asin(a),
  acos: (a) => Math.acos(a),
  atan: (a) => Math.atan(a),
  sinh: (a) => Math.sinh(a),
  cosh: (a) => Math.cosh(a),
  tanh: (a) => Math.tanh(a),
  abs: (a) => Math.abs(a),
  sqrt: (a) => Math.sqrt(a),
  ln: (a) => Math.log(a),
  log: (a) => Math.log10(a),
  log2: (a) => Math.log2(a),
  exp: (a) => Math.exp(a),
  floor: (a) => Math.floor(a),
  ceil: (a) => Math.ceil(a),
  round: (a) => Math.round(a),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
};

export class MathParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MathParseError';
  }
}

export function tokenizeExpression(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          dotCount++;
          if (dotCount > 1) {
            throw new MathParseError(`Invalid number literal near "${numStr}."`);
          }
        }
        numStr += input[i];
        i++;
      }
      if (numStr === '.') {
        throw new MathParseError('Standalone "." is not a valid number');
      }
      tokens.push({ type: 'number', value: numStr });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i++;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',' });
      i++;
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new MathParseError(`Unsupported character "${ch}" in expression`);
  }

  return tokens;
}

class RecursiveDescentParser {
  private pos = 0;
  private readonly tokens: Token[];
  private readonly vars: Record<string, number>;

  constructor(tokens: Token[], vars: Record<string, number>) {
    this.tokens = tokens;
    this.vars = vars;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  public parse(): number {
    if (this.tokens.length === 0) {
      throw new MathParseError('Expression cannot be empty');
    }
    const result = this.parseExpression();
    if (this.pos < this.tokens.length) {
      throw new MathParseError(`Unexpected token "${this.tokens[this.pos].value}"`);
    }
    return result;
  }

  private parseExpression(): number {
    let left = this.parseTerm();
    while (this.peek()?.type === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parsePower();
    while (this.peek()?.type === 'op' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume().value;
      const right = this.parsePower();
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  private parsePower(): number {
    const base = this.parseUnary();
    if (this.peek()?.type === 'op' && this.peek()?.value === '^') {
      this.consume();
      const exponent = this.parsePower(); // right-associative
      return Math.pow(base, exponent);
    }
    return base;
  }

  private parseUnary(): number {
    if (this.peek()?.type === 'op' && (this.peek()?.value === '-' || this.peek()?.value === '+')) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === '-' ? -val : val;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new MathParseError('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      this.consume();
      return Number(tok.value);
    }

    if (tok.type === 'lparen') {
      this.consume();
      const val = this.parseExpression();
      if (this.peek()?.type !== 'rparen') {
        throw new MathParseError('Missing closing parenthesis ")"');
      }
      this.consume();
      return val;
    }

    if (tok.type === 'ident') {
      this.consume();
      const name = tok.value;

      if (this.peek()?.type === 'lparen') {
        const fn = FUNCTIONS[name];
        if (!fn) {
          throw new MathParseError(`Unknown function "${name}"`);
        }
        this.consume(); // '('
        const args: number[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseExpression());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseExpression());
          }
        }
        if (this.peek()?.type !== 'rparen') {
          throw new MathParseError(`Missing closing parenthesis for function "${name}"`);
        }
        this.consume(); // ')'
        if (args.length === 0) {
          throw new MathParseError(`Function "${name}" requires at least 1 argument`);
        }
        return fn(...args);
      }

      if (name in this.vars) {
        return this.vars[name];
      }
      if (name in CONSTANTS) {
        return CONSTANTS[name];
      }
      throw new MathParseError(`Unknown identifier "${name}"`);
    }

    throw new MathParseError(`Unexpected token "${tok.value}"`);
  }
}

export function evaluateSafeExpression(
  expression: string,
  variables: Record<string, number> = {}
): number {
  const tokens = tokenizeExpression(expression);
  const parser = new RecursiveDescentParser(tokens, variables);
  return parser.parse();
}

export function numericalDerivative(
  expression: string,
  x: number,
  h = 1e-5
): number {
  const fPlus = evaluateSafeExpression(expression, { x: x + h });
  const fMinus = evaluateSafeExpression(expression, { x: x - h });
  return (fPlus - fMinus) / (2 * h);
}

export function riemannIntegral(
  expression: string,
  a: number,
  b: number,
  steps = 200
): number {
  if (steps <= 0 || a === b) return 0;
  const dx = (b - a) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const mid = a + (i + 0.5) * dx;
    const y = evaluateSafeExpression(expression, { x: mid });
    if (Number.isFinite(y)) {
      sum += y * dx;
    }
  }
  return sum;
}
