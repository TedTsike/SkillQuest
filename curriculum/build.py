"""Build offline study files. Run only on the bundled, trusted authoring data, never learner input."""
from pathlib import Path
import json, random, sqlite3, platform, collections, copy, heapq, functools, bisect, itertools, io, re, math
from math import exp, log, ceil, sqrt, comb
import numpy as np
import pandas as pd

BASE=Path(__file__).parent
OUT=BASE.parent/'src'/'units'
OUT.mkdir(exist_ok=True)
def write(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def read(name):
    return [s.split('|') for s in (BASE/name).read_text(encoding='utf8').strip().splitlines()]
def sentence(s):
    return s[0].upper()+s[1:]+'.'
def reference(title,url):return dict(title=title,url=url)
refs={
 'sec':reference('NIST · AI Risk Management Framework, Generative AI Profile','https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence'),
 'agency':reference('OWASP · Excessive Agency','https://genai.owasp.org/llmrisk/llm062025-excessive-agency/'),
 'attention':reference('PyTorch · Transformer','https://docs.pytorch.org/docs/stable/generated/torch.nn.Transformer.html'),
 'cv':reference('scikit-learn · Common pitfalls','https://scikit-learn.org/stable/common_pitfalls.html'),
 'py':reference('Python · Data structures','https://docs.python.org/3/tutorial/datastructures.html'),
 'np':reference('NumPy · Broadcasting','https://numpy.org/doc/stable/user/basics.broadcasting.html'),
 'sql':reference('SQLite · Window functions','https://www.sqlite.org/windowfunctions.html')
}
# Start indices are one-based. A unit groups adjacent cases by the skill practised.
groups={
 'py':{1:'Sequences & collections',8:'Syntax & numeric semantics',12:'Functions, scope & closures',16:'Object-oriented design',19:'Iterators, generators & decorators',23:'Errors, files & patterns',27:'Functional programming & search',30:'Queues, heaps & traversal',34:'Dynamic programming & windows',38:'Memory & mutability',40:'Concurrency & asyncio',44:'NumPy & Pandas',48:'Testing, APIs & JSON',52:'Performance & complexity',56:'Clean interfaces & algorithms'},
 'ml':{1:'Supervised learning & regularisation',7:'Trees, forests & boosting',13:'Margins & neighbourhoods',17:'Clustering & density',21:'Reduction & label efficiency',25:'Features & selection',28:'Bias, variance & losses',32:'Optimisation & model selection',38:'Evaluation metrics',42:'Imbalance & leakage',45:'Forecasting & ensembles',48:'Model interpretation',51:'Calibration & uncertainty',54:'Shift & cross-dataset transfer',57:'Vision research & ablations',61:'Deployment & drift',65:'ML system design',69:'Shared representations & generalisation'},
 'ai':{1:'Agents & search',7:'Backpropagation & initialisation',11:'Normalisation & optimisers',15:'Convolutional networks',18:'Detection & segmentation',23:'Transfer & recurrent networks',27:'Transformer attention',31:'Tokens, embeddings & pretraining',35:'Instruction tuning & adapters',38:'RAG & semantic search',43:'Diffusion models',45:'Reinforcement learning',48:'Multimodal AI & agent tools',52:'Compression & distillation',55:'Inference & GPU memory',58:'Reliability, evaluation & MLOps'},
 'ds':{1:'Statistics & probability',5:'Distributions',9:'Sampling & uncertainty',14:'Testing & effect sizes',18:'Correlation & causality',22:'Regression & linear algebra',27:'Experiments & power',31:'Cleaning & missingness',36:'Pandas, NumPy & joins',40:'SQL analytics',45:'Visualisation & time series',50:'Product metrics',53:'ETL & validation',57:'Business decisions'},
 'sec':{1:'Threat modelling & architecture',6:'Prompt injection & policy evaluation',9:'Training integrity & robustness',12:'Model and membership privacy',15:'Differential privacy & federation',20:'Supply chain & safe loading',23:'LLM and RAG boundaries',26:'Agent permissions & isolation',31:'Authorised evaluation & disclosure',34:'Alignment & specification gaming',37:'Oversight & interpretability',40:'Capability, shift & calibration',44:'Human control & independent evaluation',47:'Governance & response'}
}
rubric=['Revise · missing a required result or relying on an unsafe assumption','Partial · sound direction but missing a key check or justification','Complete · covers each essential point and defends the assumptions']
def open_answer(points,alt,miss):
    return dict(points=points,alternative=alt,mistake=miss,rubric=rubric)
database=sqlite3.connect(':memory:')
database.executescript("""
CREATE TABLE customers(cid INTEGER PRIMARY KEY,name TEXT);
CREATE TABLE orders(oid INTEGER PRIMARY KEY,cid INTEGER,amount INTEGER);
INSERT INTO customers VALUES (1,'Lee'),(2,'Nia'),(3,'Kai');
INSERT INTO orders VALUES (1,1,10),(2,2,15),(3,1,25),(4,2,12),(5,1,8);
""")
sql_table='customers(cid, name)\n1 Lee  ·  2 Nia  ·  3 Kai\norders(oid, cid, amount)\n1  1  10\n2  2  15\n3  1  25\n4  2  12\n5  1   8'
def lab(s,i,record):
    if s=='py':
        task,expr,tests,why=record
        expr=expr.strip()
        program='def solve(r):\n    return '+expr
        # The authoring fixtures are checked locally, outside Electron.
        env=globals().copy()
        exec(program,env)
        pairs=[(x,repr(env['solve'](eval(x,env)))) for x in tests.split(';')]
        sample='\n'.join(f'solve({x}) → {y}' for x,y in pairs)
        modules=[m for m in ('np','pd','collections','math','re','json','itertools','heapq','bisect','copy','io','functools') if m+'.' in expr]
        note='\nAvailable modules or aliases · '+', '.join(modules) if modules else ''
        base=dict(validation='Execution-verified',version='Python '+platform.python_version(),why=why+'.',hint=why,tests=sample)
        if i in [2,5,7,9,12,13,17,22,23,25,28,38,39,45,49,50,54,56]:
            return dict(**base,type='output',prompt=f'Predict the printed result. Use Python repr formatting.\n{task}.',code=program+'\nprint(repr(solve('+pairs[0][0]+')))'+note,answer=[pairs[0][1]])
        if i in [4,8,15,19,21,26,29,31,44,47,48,51]:
            token={4:'sorted',8:'partition',15:'None',19:'next',21:'from_iterable',26:'fullmatch',29:'bisect_left',31:'nlargest',44:'mean',47:'transform',48:'product',51:'set'}[i]
            assert token in expr
            return dict(**base,type='completion',prompt=task+'. Supply the missing name.',code=program.replace(token,'___',1)+'\n'+sample+note,answer=[token])
        return dict(**base,type='coding',prompt=task+'. Implement solve(r) and justify its cost.',code=sample+note,answer=[program],**open_answer([why,'Match all supplied examples','State time and auxiliary space in terms of input size'],'A loop or standard library implementation with the same observable contract is valid.','Checking only the first fixture or silently mutating input.'))
    if s=='sec':
        prompt,truth,why=record
        return dict(type='binary',prompt=prompt,options=['True','False'],answer=['True' if truth=='1' else 'False'],why=why,hint='Identify the exact scope of the guarantee and consider an exception.')
    prompt,expr,target=record
    if prompt=='sql':
        rows=database.execute(target).fetchall()
        solution='\n'.join(' | '.join(str(x) if x!=None else 'NULL' for x in row) for row in rows)
        return dict(type='coding',prompt='SQLite · '+expr,code=sql_table,answer=[target],tests=solution,validation='Execution-verified',version='SQLite '+sqlite3.sqlite_version,why='Applying the query to the displayed rows gives\n'+solution,hint='State the output grain before selecting columns.',**open_answer(['Use the requested grain and operation','Return the expected values and ordering','Account for unmatched rows or ties where applicable'],'Equivalent SQL with the same result and requested semantics is acceptable.','Checking totals without verifying individual result rows.'))
    result=eval(expr)
    assert abs(result-float(target))<=0.000051,(s,i,expr,result,target)
    return dict(type='calc',prompt=prompt,answer=[target],why=f'Compute {expr.strip()} = {result:.6g}. '+('Round only at the end.' if result!=float(target) else 'Keep the units in the question.'),hint='Set up the expression before substituting. Check the denominator, sign and units.',validation='Calculation-verified',formula=expr.strip())
briefs={(s,int(i)):(story,plan,limit) for f in ('contexts.txt','contexts2.txt') for s,i,story,plan,limit in read(f)}
bugs={int(i):(code.replace('~','\n'),correct,options.split(','),why) for i,code,correct,options,why in read('bugs.txt') if i!='55'}
def build(s):
    rows=read(s+'.txt')
    labs=read({'py':'python.txt','sec':'sec.audit'}.get(s,s+'.math'))
    assert len(rows)==len(labs)
    path=OUT/s
    path.mkdir(exist_ok=True)
    units={}
    for i,row in enumerate(rows,1):
        name,goal,idea,risk,test,fix,cost=row
        topic=max(k for k in groups[s] if k<=i)
        label=groups[s][topic]
        rng=random.Random(s+str(i))
        near=[r for r in rows if r!=row and abs(rows.index(r)+1-i)<=5]
        rng.shuffle(near)
        # Directed forward pairs make A/B and B/A versions of a task impossible.
        indices=list(range(1,6))
        rng.shuffle(indices)
        b,c,d=[rows[(i-1+step)%len(rows)] for step in indices[:3]]
        distractors=near[:3]
        core=sentence(idea)+' '+sentence(risk)+' To check, '+test+'.'
        def choices(k):
            a=[r[k] for r in [row,*distractors]]
            rng.shuffle(a)
            return a
        source=None
        if s=='sec':source=refs['agency' if i in [5,6,7,26,27] else 'sec']
        if s=='py' and i<=7:source=refs['py']
        if s=='py' and i==44:source=refs['np']
        if s=='ml' and i in [25,26,27,34,35,36,43,44]:source=refs['cv']
        if s=='ai' and i in [27,28,29,33]:source=refs['attention']
        if s=='ds' and i in [42,43,44]:source=refs['sql']
        story,plan,limit=briefs[s,topic]
        case=lab(s,i,labs[i-1])
        unit=units.setdefault(topic,dict(id=f'{s}-{topic:02}',topic=label,notes=[],questions=[]))
        unit['notes'].append(dict(title=name,concept=sentence(idea),example=f'To {goal}, watch for this problem — {risk}. One response is to {fix}.',formula=(case['prompt']+'\n'+case['why']) if case.get('formula') else ((case['prompt']+'\n'+case['tests'].split('\n')[0]) if case.get('tests') else '')))
        def q(t,p,a,h,w,**extra):
            return dict(type=t,prompt=p,answer=[a] if isinstance(a,str) else a,hint=h,why=w,**extra)
        pair=[fix,b[5],c[5],d[5]]
        rng.shuffle(pair)
        questions=[
          q('choice',f'You need to {goal}. Which option most directly addresses this requirement?',name,sentence(idea),core,options=choices(0)),
          q('flash',f'{name} · Explain the central mechanism from memory.',sentence(idea),'Start from the goal — '+goal+'.',f'This helps you {goal}. A remaining limitation is that {cost}.'),
          q('scenario',f'A team uses {name} to {goal}. Which failure is most directly associated with that decision?',risk,sentence(idea),sentence(risk)+' To investigate, '+test+'. Then '+fix+'.',options=choices(3)),
          q('debug',f'Investigate this observation — {risk}. Which check would give the most direct evidence?',test,'Focus on the assumption behind '+name+'.',sentence(test)+' This targets the risk that '+risk+'. '+sentence(idea),options=choices(4)),
          q('written',f'Propose a correction for this {name} issue and explain how to verify it.\n{sentence(risk)}',sentence(fix)+' Verify the result — '+test+'. '+sentence(idea),sentence(idea),'Address the underlying mechanism and verify the corrected behaviour on a fresh case.',**open_answer([fix,test],'Another intervention is valid if it addresses the same failure and includes evidence from a before-and-after comparison.',f'Ignoring the possibility that {cost}.')),
          q('multi',f'Two reviews found separate problems. Select the two changes that most directly address them.\nA · {sentence(risk)}\nB · {sentence(b[3])}',[fix,b[5]],'Assign one action to each finding.',f'A · {name} — {fix}, since {idea}.\nB · {b[0]} — {b[5]}, since {b[2]}.',options=pair),
          q('compare',f'Distinguish {name} from {c[0]}. Give a concrete use and explain the mechanism of each. Could either replace the other for both requirements?',f'{name} can help {goal} because {idea}. {c[0]} can help {c[1]} because {c[2]}. Substitution requires preserving both behaviours. Check each against its own requirement.',f'Consider two tasks — {goal}, and {c[1]}.','A shared application domain does not establish equivalent behaviour.',**open_answer([idea,c[2],goal,c[1]],'A worked counterexample or combined design is valid if it exhibits both mechanisms.','Judging equivalence by the names or a single shared use.')),
          case,
          q('interview',f'Give a concise recommendation to a lead considering {name}. The goal is to {goal}. Explain the downside and a release condition in plain language.',f'I would pilot this because {idea}. Budget for the possibility that {cost}. Before wider use, {test}. If the concern persists, {fix} and repeat the check.',f'Which evidence would reduce uncertainty about whether {risk}?','A credible recommendation ties the trade-off to a decision and a measurable check.',**open_answer([cost,test,'State when to proceed or hold back'],f'Deferring deployment is defensible if {cost}. Explain which evidence would change the decision.',f'Promising that {name} alone will eliminate the risk.')),
          q('design',f'{story}\n\nYou own the {name} review. A colleague proposes the following change — {fix}. Design a falsifiable check of its value, address the constraint that {cost}, and state when you would withhold approval.',f'I would first establish whether {risk}. In a controlled comparison, {test}. Hold the other changes fixed, then {fix} and repeat on independent examples. {plan} Compare the benefit against the cost — {cost}. {limit}',f'Isolate the claim about {name}. What evidence could rule it out?',f'{sentence(idea)} The proposed intervention needs both a direct check and a decision rule. {limit}',**open_answer([test,plan,'Compare the intervention against the unchanged baseline',limit],f'A staged pilot with a predeclared rollback rule is reasonable if the offline evidence is insufficient. In particular, track whether {risk}.',f'Ignoring the operational constraint — {cost}.'))
        ]
        if s=='py' and i in bugs:
            snippet,error,wrong,why=bugs[i]
            try:
                exec(snippet,globals().copy())
            except Exception as exc:
                assert type(exc).__name__==error,(snippet,type(exc),error)
            else:raise AssertionError(snippet)
            options=[error,*wrong]
            rng.shuffle(options)
            questions[3]=q('debug',f'{name} · Which exception reaches the caller? Assume the standard imports, including np for NumPy and pd for Pandas.',error,sentence(idea),why,options=options,code=snippet,validation='Execution-verified',version='Python '+platform.python_version())
        for n,item in enumerate(questions):
            level=[0,0,1,1,1,1,2,2,2,3][n]
            objective=['Select a method','Recall the mechanism','Anticipate a failure','Choose a diagnostic','Repair and verify','Prioritise interventions','Contrast two approaches','Apply the concept','Communicate a recommendation','Design an independent evaluation'][n]
            unit['questions'].append(dict(id=f'{s}.v2.{i:03}.{n}',subject=s,topic=label,subtopic=name,difficulty=level,seconds=[35,45,60,70,150,90,180,150,180,300][n],tags=[name,label,item['type']],objective=objective+' · '+name,relevance='Technical interview',origin='Original',reference=source,**({'validation':'Reasoning-reviewed'}|item)))
    for key,u in units.items():write(path/f'{key:02}.json',u)
    print(s,sum(len(u['questions']) for u in units.values()))
for subject in groups:build(subject)
