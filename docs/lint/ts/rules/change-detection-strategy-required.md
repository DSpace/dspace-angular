[DSpace ESLint plugins](../../../../lint/README.md) > [TypeScript rules](../index.md) > `dspace-angular-ts/change-detection-strategy-required`
_______

Requires the change detection strategy from being explicitly declared. Starting from Angular 22 the default value is OnPush, old components should keep using Eager to preserve their old behaviour.

_______

[Source code](../../../../lint/src/rules/ts/change-detection-strategy-required.ts)



### Examples


#### Valid code
    
##### Having a changeDetection explicitly set to OnPush is valid
        
```typescript
@Component({
  selector: 'ds-test',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestComponent {}
```
        
    
##### Having a changeDetection explicitly set to Eager is valid
        
```typescript
@Component({
  selector: 'ds-test',
  changeDetection: ChangeDetectionStrategy.Eager,
})
class TestComponent {}
```
        
    



#### Invalid code  &amp; automatic fixes
    
##### Should have explicit changeDetection declaration
        
```typescript
@Component({
  selector: 'ds-test',
})
class TestComponent {}

        

```
Will produce the following error(s):
```
The @Component decorator should be specify a changeDetection strategy.
```
        
    

