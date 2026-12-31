import {
  AST_NODE_TYPES,
  ESLintUtils,
  TSESTree,
} from '@typescript-eslint/utils';
import { RuleContext } from '@typescript-eslint/utils/ts-eslint';

import {
  DSpaceESLintRuleInfo,
  NamedTests,
} from '../../util/structure';

export enum Message {
  REQUIRES_EXPLICIT_CHANGE_DETECTION_STRATEGY_DECLARATION = 'requiresExplicitChangeDetectionStrategyDeclaration',
}

export const info: DSpaceESLintRuleInfo = {
  name: 'change-detection-strategy-required',
  meta: {
    docs: {
      description: 'Requires the change detection strategy from being explicitly declared. Starting from Angular 22 the default value is OnPush, old components should keep using Eager to preserve their old behaviour.',
    },
    messages: {
      [Message.REQUIRES_EXPLICIT_CHANGE_DETECTION_STRATEGY_DECLARATION]: 'The @Component decorator should be specify a changeDetection strategy.',
    },
    type: 'problem',
    fixable: 'code',
    schema: [],
  },
  optionDocs: [],
  defaultOptions: [],
};

export const rule = ESLintUtils.RuleCreator.withoutDocs({
  meta: info.meta,
  defaultOptions: info.defaultOptions,
  create(context: RuleContext<any, any>) {
    return {
      ['ClassDeclaration > Decorator > CallExpression[callee.name="Component"] > ObjectExpression']: (node: TSESTree.ObjectExpression) => {
        if (node === undefined) {
          return;
        }
        const hasChangeDetection = node.properties.some(property => property.type === AST_NODE_TYPES.Property && property.key.type === AST_NODE_TYPES.Identifier && property.key.name === 'changeDetection');
        if (!hasChangeDetection) {
          return context.report({
            messageId: Message.REQUIRES_EXPLICIT_CHANGE_DETECTION_STRATEGY_DECLARATION,
            node,
          });
        }
      },
    };
  },
});

export const tests: NamedTests = {
  plugin: info.name,
  valid: [
    {
      name: 'Having a changeDetection explicitly set to OnPush is valid',
      code: `
@Component({
  selector: 'ds-test',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestComponent {}`,
    },
    {
      name: 'Having a changeDetection explicitly set to Eager is valid',
      code: `
@Component({
  selector: 'ds-test',
  changeDetection: ChangeDetectionStrategy.Eager,
})
class TestComponent {}`,
    },
  ],
  invalid: [
    {
      name: 'Should have explicit changeDetection declaration',
      code: `
@Component({
  selector: 'ds-test',
})
class TestComponent {}`,
      errors: [
        {
          messageId: Message.REQUIRES_EXPLICIT_CHANGE_DETECTION_STRATEGY_DECLARATION,
        },
      ],
    },
  ],
};
