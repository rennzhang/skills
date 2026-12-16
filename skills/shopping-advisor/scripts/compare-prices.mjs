#!/usr/bin/env node
import { readFileSync } from "node:fs";

function requireFields(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      keys.some((key) => !Object.hasOwn(value, key)) || Object.keys(value).length !== keys.length) {
    throw new Error("请按样例填写字段 " + keys.join(", "));
  }
}

function comparePrices(input) {
  requireFields(input, ["currency", "unit", "offers"]);
  const { currency, unit, offers } = input;
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency) || typeof unit !== "string" || !unit.trim() ||
      !Array.isArray(offers) || !offers.length) throw new Error("请提供币种、计量单位和至少一笔报价");

  const names = new Set();
  const rows = offers.map((offer, index) => {
    requireFields(offer, ["name", "subtotal", "shipping", "discount", "quantity"]);
    const { name, subtotal, shipping, discount, quantity } = offer;
    if (typeof name !== "string" || !name.trim() || names.has(name.trim())) {
      throw new Error("报价名称不能为空或重复");
    }
    names.add(name.trim());
    if (![subtotal, shipping, discount, quantity, subtotal + shipping].every(
      (value) => Number.isSafeInteger(value) && value >= 0
    ) || quantity === 0 || discount > subtotal + shipping) {
      throw new Error("请检查第 " + (index + 1) + " 笔报价的整数金额、优惠上限和正整数数量");
    }
    const total = subtotal + shipping - discount;
    const rounded = (BigInt(total) * 200n + BigInt(quantity)) / (2n * BigInt(quantity));
    const perUnit = String(rounded / 100n) + "." + String(rounded % 100n).padStart(2, "0");
    return { name, total, quantity, perUnit };
  });
  rows.sort((left, right) => Number(BigInt(left.total) * BigInt(right.quantity) - BigInt(right.total) * BigInt(left.quantity)));
  return { currency, unit, rows };
}

if (process.argv.length === 3 && ["-h", "--help"].includes(process.argv[2])) {
  console.log("Usage: node compare-prices.mjs offers.json\n  -h, --help  显示帮助\n按 samples/offers.json 提供同币种报价，输出订单总额与单位价格。");
  process.exit(0);
}

try {
  if (process.argv.length !== 3) throw new Error("用法 node compare-prices.mjs offers.json");
  const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
  console.log(JSON.stringify(comparePrices(input), null, 2));
} catch (error) {
  console.error(error instanceof SyntaxError ? "报价 JSON 格式错误" : error.message);
  process.exitCode = 1;
}
