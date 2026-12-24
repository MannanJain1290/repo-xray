
import { parse } from "@babel/parser";
import traverseModule from "@babel/traverse";

import type { DependencyKind } from "../types/parser.js";

const traverse =
  typeof traverseModule === "function"
    ? traverseModule
    : (
        traverseModule as unknown as {
          default: typeof traverseModule;
        }
      ).default;

export interface RawDependency {
  source: string;
  kind: DependencyKind;
  line: number;
}

export interface ExtractionResult {
  dependencies: RawDependency[];
  exports: string[];
}

export function extractDependencies(
  content: string,
  extension: string
): ExtractionResult {
  const dependencies: RawDependency[] = [];
  const exports = new Set<string>();

  const isTypeScript = [
    ".ts",
    ".tsx",
    ".mts",
    ".cts",
  ].includes(extension);

  const supportsJSX = [
    ".js",
    ".jsx",
    ".tsx",
  ].includes(extension);

  const ast = parse(content, {
    sourceType: "unambiguous",
    createImportExpressions: true,
    plugins: [
      ...(isTypeScript ? ["typescript" as const] : []),
      ...(supportsJSX ? ["jsx" as const] : []),
      "decorators-legacy",
    ],
  });

  function addDependency(
    source: string,
    kind: DependencyKind,
    line: number
  ): void {
    dependencies.push({
      source,
      kind,
      line,
    });
  }

  traverse(ast, {
    ImportDeclaration({ node }) {
      const typeOnly =
        node.importKind === "type" ||
        (
          node.specifiers.length > 0 &&
          node.specifiers.every(
            (specifier) =>
              specifier.type === "ImportSpecifier" &&
              specifier.importKind === "type"
          )
        );

      addDependency(
        node.source.value,
        typeOnly ? "type-import" : "import",
        node.loc?.start.line ?? 0
      );
    },

    CallExpression({ node, scope }) {
      const argument = node.arguments[0];

      if (
        node.callee.type === "Identifier" &&
        node.callee.name === "require" &&
        !scope.hasBinding("require") &&
        argument?.type === "StringLiteral"
      ) {
        addDependency(
          argument.value,
          "require",
          node.loc?.start.line ?? 0
        );
      }

      if (
        node.callee.type === "Import" &&
        argument?.type === "StringLiteral"
      ) {
        addDependency(
          argument.value,
          "dynamic-import",
          node.loc?.start.line ?? 0
        );
      }
    },

    ImportExpression({ node }) {
      if (node.source.type === "StringLiteral") {
        addDependency(
          node.source.value,
          "dynamic-import",
          node.loc?.start.line ?? 0
        );
      }
    },

    ExportNamedDeclaration({ node }) {
      if (node.source) {
        addDependency(
          node.source.value,
          node.exportKind === "type"
            ? "type-import"
            : "re-export",
          node.loc?.start.line ?? 0
        );
      }

      for (const specifier of node.specifiers) {
        const exported = specifier.exported;

        if (exported.type === "Identifier") {
          exports.add(exported.name);
        } else {
          exports.add(exported.value);
        }
      }

      const declaration = node.declaration;

      if (!declaration) return;

      if (
        declaration.type === "FunctionDeclaration" ||
        declaration.type === "ClassDeclaration"
      ) {
        if (declaration.id) {
          exports.add(declaration.id.name);
        }
      }

      if (
        declaration.type === "VariableDeclaration"
      ) {
        for (const item of declaration.declarations) {
          if (item.id.type === "Identifier") {
            exports.add(item.id.name);
          }
        }
      }

      if (
        declaration.type === "TSInterfaceDeclaration" ||
        declaration.type === "TSTypeAliasDeclaration" ||
        declaration.type === "TSEnumDeclaration"
      ) {
        exports.add(declaration.id.name);
      }
    },

    ExportDefaultDeclaration() {
      exports.add("default");
    },

    ExportAllDeclaration({ node }) {
      addDependency(
        node.source.value,
        node.exportKind === "type"
          ? "type-import"
          : "re-export",
        node.loc?.start.line ?? 0
      );

      exports.add("*");
    },

    TSImportEqualsDeclaration({ node }) {
      const reference = node.moduleReference;

      if (
        reference.type === "TSExternalModuleReference" &&
        reference.expression.type === "StringLiteral"
      ) {
        addDependency(
          reference.expression.value,
          "require",
          node.loc?.start.line ?? 0
        );
      }
    },
  });

  return {
    dependencies,
    exports: Array.from(exports),
  };
}
