// Money Battle · bilingual dynamic question templates. Pure functions; no DOM.
// All money values in these examples are fictional, not product rates.
const QTemplates = (() => {
  const list = [];
  const add = (id,c,d,fn) => list.push({id,c,d,fn});
  const R = (rng,n,m) => n+Math.floor(rng()*(m-n+1));
  const pick = (rng,a) => a[R(rng,0,a.length-1)];
  const rm = n => 'RM'+Number(n.toFixed(2)).toLocaleString('en-MY',{maximumFractionDigits:2});
  const pct = n => Number(n.toFixed(2))+'%';
  function num(z,e,n,w1,w2,whyZ,whyE,format=rm) {
    const opts=[n,w1,w2].map(format);
    if(new Set(opts).size!==3) throw Error('Duplicate options: '+z);
    return {a:0,zh:{q:z,o:opts,e:whyZ},en:{q:e,o:opts,e:whyE}};
  }
  function scenario(z,e,zo,eo,ze,ee) {return {a:0,zh:{q:z,o:zo,e:ze},en:{q:e,o:eo,e:ee}};}
  const unit = n => String(n);
  // savings
  add('weekly-save','save',1,r=>{let m=5*R(r,1,12),w=R(r,4,24),v=m*w;return num(`每周存 ${rm(m)}，存 ${w} 周共多少？`,`Save ${rm(m)} weekly for ${w} weeks. Total?`,v,v+m,v-m,`${m} × ${w} = ${rm(v)}。`,`${m} × ${w} = ${rm(v)}.`);});
  add('goal-gap','save',2,r=>{let m=10*R(r,2,8),w=R(r,4,15),s=10*R(r,3,20),g=s+m*w;return num(`目标 ${rm(g)}，已存 ${rm(s)}，每周存 ${rm(m)}。还要几周？`,`Goal ${rm(g)}; saved ${rm(s)}. Save ${rm(m)} weekly. Weeks left?`,w,w+2,w-2,`(${g} − ${s}) ÷ ${m} = ${w} 周。`,`(${g} − ${s}) ÷ ${m} = ${w} weeks.`,unit);});
  add('save-share','save',1,r=>{let m=100*R(r,2,9),p=5*R(r,2,7),v=m*p/100;return num(`收入 ${rm(m)}，存下 ${p}%。储蓄多少？`,`Save ${p}% of ${rm(m)}. Amount?`,v,m-v,v+10,`${m} × ${p}% = ${rm(v)}。`,`${m} × ${p}% = ${rm(v)}.`);});
  add('simple-interest','save',2,r=>{let m=1000*R(r,1,9),p=R(r,2,6),v=m*p/100;return num(`假设年单利 ${p}%，存 ${rm(m)} 一年，利息多少？`,`At ${p}% simple annual interest, interest on ${rm(m)} after one year?`,v,v*2,v/2,`${m} × ${p}% = ${rm(v)}。`,`${m} × ${p}% = ${rm(v)}.`);});
  add('save-two-sources','save',2,r=>{let a=10*R(r,4,15),b=5*R(r,2,7),m=R(r,2,6),v=(a+b)*m;return num(`每月零用钱存 ${rm(a)}，兼职存 ${rm(b)}，${m} 个月共存多少？`,`Save ${rm(a)} allowance and ${rm(b)} work income monthly. Total in ${m} months?`,v,a*m,b*m,`(${a} + ${b}) × ${m} = ${rm(v)}。`,`(${a} + ${b}) × ${m} = ${rm(v)}.`);});
  // spending
  add('discount-price','spend',1,r=>{let m=20*R(r,3,15),p=10*R(r,1,4),v=m*(100-p)/100;return num(`原价 ${rm(m)}，折扣 ${p}%。售价？`,`Price ${rm(m)}, ${p}% off. Sale price?`,v,m*p/100,m,`${m} × ${100-p}% = ${rm(v)}。`,`${m} × ${100-p}% = ${rm(v)}.`);});
  add('unit-price','spend',2,r=>{let n=R(r,3,10),m=R(r,2,9),v=m*n;return num(`${n} 瓶饮料共 ${rm(v)}，平均每瓶多少钱？`,`${n} drinks cost ${rm(v)}. Price per bottle?`,m,m+1,v,`${v} ÷ ${n} = ${rm(m)}。`,`${v} ÷ ${n} = ${rm(m)}.`);});
  add('delivery-total','spend',1,r=>{let a=5*R(r,4,30),b=R(r,3,12);return num(`网购 ${rm(a)}，运费 ${rm(b)}。总支出？`,`Online item ${rm(a)} plus delivery ${rm(b)}. Total cost?`,a+b,a,a+2*b,`${a} + ${b} = ${rm(a+b)}。`,`${a} + ${b} = ${rm(a+b)}.`);});
  add('cash-change','spend',1,r=>{let a=R(r,11,70),b=100;return num(`商品 ${rm(a)}，付 ${rm(b)}。找回多少？`,`Item costs ${rm(a)}. Pay ${rm(b)}. Change?`,b-a,b-a+5,b-a-5,`${b} − ${a} = ${rm(b-a)}。`,`${b} − ${a} = ${rm(b-a)}.`);});
  add('subscription-year','spend',2,r=>{let m=R(r,5,40),v=m*12;return num(`会员每月 ${rm(m)}，一年总费用多少？`,`Membership costs ${rm(m)} monthly. Annual cost?`,v,m*10,m*6,`${m} × 12 = ${rm(v)}。`,`${m} × 12 = ${rm(v)}.`);});
  // budget
  add('budget-left','budget',1,r=>{let a=50*R(r,6,16),b=10*R(r,6,12),c=10*R(r,2,5),v=a-b-c;return num(`预算 ${rm(a)}，交通 ${rm(b)}、伙食 ${rm(c)}，还剩？`,`Budget ${rm(a)}; transport ${rm(b)}, food ${rm(c)}. Left?`,v,a-b,a-c,`${a} − ${b} − ${c} = ${rm(v)}。`,`${a} − ${b} − ${c} = ${rm(v)}.`);});
  add('cashflow','budget',2,r=>{let a=100*R(r,6,20),b=100*R(r,2,4),c=50*R(r,1,3),v=a-b+c;return num(`期初 ${rm(a)}，支出 ${rm(b)}，另收 ${rm(c)}。期末余额？`,`Opening cash ${rm(a)}, spend ${rm(b)}, receive ${rm(c)}. Closing cash?`,v,a-b,a+c,`${a} − ${b} + ${c} = ${rm(v)}。`,`${a} − ${b} + ${c} = ${rm(v)}.`);});
  add('daily-limit','budget',2,r=>{let d=R(r,3,7),m=R(r,6,18),s=R(r,15,60),a=s+d*m;return num(`预算 ${rm(a)}，已花 ${rm(s)}，剩 ${d} 天。每天最多？`,`Budget ${rm(a)}, spent ${rm(s)}, ${d} days left. Daily limit?`,m,m+2,m-2,`(${a} − ${s}) ÷ ${d} = ${rm(m)}。`,`(${a} − ${s}) ÷ ${d} = ${rm(m)}.`);});
  add('overbudget','budget',1,r=>{let b=50*R(r,3,10),d=5*R(r,2,16),a=b+d;return num(`预算 ${rm(b)}，实际用 ${rm(a)}。超支多少？`,`Budget ${rm(b)}, actual spending ${rm(a)}. Overspend?`,d,a,b,`${a} − ${b} = ${rm(d)}。`,`${a} − ${b} = ${rm(d)}.`);});
  add('budget-percent','budget',2,r=>{let a=100*R(r,3,12),p=10*R(r,2,4),v=a*p/100;return num(`收入 ${rm(a)}，交通占 ${p}%。交通预算多少？`,`Income ${rm(a)}; transport takes ${p}%. Transport budget?`,v,a-v,v+20,`${a} × ${p}% = ${rm(v)}。`,`${a} × ${p}% = ${rm(v)}.`);});
  // business
  add('sales-revenue','biz',1,r=>{let p=R(r,2,12),n=R(r,10,40),v=p*n;return num(`售出 ${n} 件，每件 ${rm(p)}。销售收入？`,`Sell ${n} items at ${rm(p)} each. Sales revenue?`,v,v+p,v-p,`${n} × ${p} = ${rm(v)}。`,`${n} × ${p} = ${rm(v)}.`);});
  add('inventory-left','biz',1,r=>{let a=R(r,30,90),b=R(r,10,25);return num(`备货 ${a} 件，卖出 ${b} 件，剩几件？`,`Stock ${a} items, sell ${b}. Units left?`,a-b,a+b,a-b+5,`${a} − ${b} = ${a-b}。`,`${a} − ${b} = ${a-b}.`,unit);});
  add('batch-cost','biz',2,r=>{let n=R(r,10,40),p=R(r,2,6),f=10*R(r,1,6),v=n*p+f;return num(`做 ${n} 件，每件材料 ${rm(p)}，场地费 ${rm(f)}。总成本？`,`Make ${n} items at ${rm(p)} materials each; rent ${rm(f)}. Total cost?`,v,n*p,n*p+2*f,`${n} × ${p} + ${f} = ${rm(v)}。`,`${n} × ${p} + ${f} = ${rm(v)}.`);});
  add('order-capacity','biz',2,r=>{let a=R(r,3,8),b=R(r,4,10),v=a*b;return num(`每小时能做 ${a} 份，工作 ${b} 小时可做几份？`,`Make ${a} orders per hour for ${b} hours. Capacity?`,v,v+a,v-a,`${a} × ${b} = ${v}。`,`${a} × ${b} = ${v}.`,unit);});
  // profit
  add('profit-unit','profit',1,r=>{let a=R(r,3,12),b=R(r,1,5),p=a+b;return num(`每件售价 ${rm(p)}，成本 ${rm(a)}。单位利润？`,`Unit selling price ${rm(p)}, cost ${rm(a)}. Unit profit?`,b,p,a+b+1,`${p} − ${a} = ${rm(b)}。`,`${p} − ${a} = ${rm(b)}.`);});
  add('profit-batch','profit',2,r=>{let a=R(r,2,8),b=R(r,2,7),p=a+b,n=R(r,10,35),v=n*b;return num(`售出 ${n} 件，单价 ${rm(p)}，单件成本 ${rm(a)}。利润？`,`Sell ${n} items at ${rm(p)}, cost ${rm(a)} each. Profit?`,v,n*p,v+b,`(${p} − ${a}) × ${n} = ${rm(v)}。`,`(${p} − ${a}) × ${n} = ${rm(v)}.`);});
  add('break-even','profit',3,r=>{let b=R(r,2,7),n=R(r,6,18),a=R(r,2,6),p=a+b,f=b*n;return num(`固定费 ${rm(f)}，售价 ${rm(p)}、单位成本 ${rm(a)}，卖几件回本？`,`Fixed cost ${rm(f)}, price ${rm(p)}, variable cost ${rm(a)}. Break-even units?`,n,n+3,n-3,`${f} ÷ (${p} − ${a}) = ${n}。`,`${f} ÷ (${p} − ${a}) = ${n}.`,unit);});
  add('profit-margin','profit',3,r=>{let p=10*R(r,1,5),m=10*R(r,2,5),a=p*(100-m)/100;return num(`售价 ${rm(p)}、成本 ${rm(a)}。利润率（利润÷售价）？`,`Price ${rm(p)}, cost ${rm(a)}. Profit margin (profit ÷ price)?`,m,m+10,m-10,`(${p} − ${a}) ÷ ${p} = ${m}% 。`,`(${p} − ${a}) ÷ ${p} = ${m}%.`,pct);});
  add('loss-amount','profit',2,r=>{let a=50*R(r,3,15),b=10*R(r,2,9);return num(`成本 ${rm(a+b)}，收入 ${rm(a)}。亏损金额？`,`Cost ${rm(a+b)}, revenue ${rm(a)}. Amount lost?`,b,a,a+b,`${a+b} − ${a} = ${rm(b)}。`,`${a+b} − ${a} = ${rm(b)}.`);});
  // risk
  add('emergency-months','risk',2,r=>{let a=100*R(r,5,15),n=R(r,2,6);return num(`必要支出每月 ${rm(a)}，备用金 ${rm(a*n)} 能撑几个月？`,`Essential expenses ${rm(a)}/month; emergency cash ${rm(a*n)} covers how many months?`,n,n+1,n-1,`${a*n} ÷ ${a} = ${n}。`,`${a*n} ÷ ${a} = ${n}.`,unit);});
  add('insurance-excess','risk',3,r=>{let d=100*R(r,1,5),c=d+100*R(r,6,15);return num(`假设维修 ${rm(c)}，保单自付额 ${rm(d)}，其余全赔。保险赔多少？`,`Repair ${rm(c)}, policy excess ${rm(d)}, rest fully covered. Payout?`,c-d,c,d,`${c} − ${d} = ${rm(c-d)}。`,`${c} − ${d} = ${rm(c-d)}.`);});
  add('cash-buffer','risk',2,r=>{let a=100*R(r,5,15),b=50*R(r,2,5);return num(`备用金 ${rm(a)}，突发维修 ${rm(b)}。用备用金后还剩？`,`Emergency fund ${rm(a)}, urgent repair ${rm(b)}. Fund left?`,a-b,a+b,a,`${a} − ${b} = ${rm(a-b)}。`,`${a} − ${b} = ${rm(a-b)}.`);});
  // problem-solving
  add('split-bill','solve',1,r=>{let n=R(r,3,8),p=R(r,8,24);return num(`${n} 人平分 ${rm(n*p)}，每人多少？`,`${n} friends split ${rm(n*p)} equally. Each pays?`,p,p+2,p-2,`${n*p} ÷ ${n} = ${rm(p)}。`,`${n*p} ÷ ${n} = ${rm(p)}.`);});
  add('repair-savings','solve',2,r=>{let a=100*R(r,5,18),b=50*R(r,2,5);return num(`同样能正常使用：新机 ${rm(a)}，维修 ${rm(b)}。维修少花多少？`,`Both restore function: replace for ${rm(a)} or repair for ${rm(b)}. Repair saves?`,a-b,a+b,a,`${a} − ${b} = ${rm(a-b)}。`,`${a} − ${b} = ${rm(a-b)}.`);});
  add('hourly-pay','solve',1,r=>{let a=R(r,7,18),b=R(r,3,8);return num(`兼职每小时 ${rm(a)}，工作 ${b} 小时，工资？`,`Part-time pay ${rm(a)}/hour for ${b} hours. Earnings?`,a*b,a*(b+1),a*(b-1),`${a} × ${b} = ${rm(a*b)}。`,`${a} × ${b} = ${rm(a*b)}.`);});
  add('travel-shortfall','solve',2,r=>{let a=50*R(r,4,15),b=50*R(r,1,3);return num(`旅行要 ${rm(a+b)}，目前有 ${rm(a)}。还差？`,`Trip costs ${rm(a+b)}, you have ${rm(a)}. Shortfall?`,b,a+b,a,`${a+b} − ${a} = ${rm(b)}。`,`${a+b} − ${a} = ${rm(b)}.`);});
  // scam: different contexts / warning signs
  add('scam-pressure','scam',1,r=>{let [z,e]=pick(r,[['网络投资','online investment'],['手机优惠','phone deal'],['二手球鞋','used sneakers'],['演唱会票','concert ticket'],['游戏点数','game credits'],['旅游配套','travel package'],['网络课程','online course'],['租房订金','rental deposit'],['兼职工作','part-time job'],['慈善募捐','charity appeal'],['限量手表','limited watch'],['抽奖活动','prize draw'],['电脑优惠','computer deal'],['礼券','gift voucher'],['二手相机','used camera']]);return scenario(`${z} 卖家催你立刻转账且不让你核实。怎么办？`,`A ${e} seller demands immediate payment without verification. What now?`,['暂停，独立核实','立刻转账','借钱付款'],['Pause and verify independently','Pay immediately','Borrow to pay'], '催促是警讯，先核实。','Pressure is a warning sign; verify first.');});
  add('scam-code','scam',1,r=>{let [z,e]=pick(r,[['自称银行职员','a supposed bank officer'],['自称客服','a supposed support agent'],['自称快递员','a supposed courier'],['自称警员','a supposed police officer'],['陌生卖家','an unknown seller'],['自称老师','a supposed teacher'],['自称亲戚','a supposed relative'],['自称电讯公司','a supposed telecom agent'],['自称平台员工','a supposed platform employee'],['自称贷款代理','a supposed loan agent'],['自称雇主','a supposed employer'],['自称交易员','a supposed trader'],['自称活动主办方','a supposed event organiser'],['自称酒店员工','a supposed hotel clerk'],['自称保险代理','a supposed insurance agent']]);return scenario(`${z} 要求你说出银行 OTP。应该？`,`${e} asks for your banking OTP. What should you do?`,['拒绝并核实身份','给出 OTP','把 OTP 发群组'],['Refuse and verify identity','Share the OTP','Post the OTP in a group'],'OTP 不能交给别人。','Never disclose an OTP to another person.');});
  add('scam-upfront','scam',2,r=>{let m=10*R(r,1,50);return scenario(`陌生招聘者要求先付 ${rm(m)} 才发兼职工资。怎么办？`,`Unknown recruiter demands ${rm(m)} before paying wages. What now?`,['不付款，查证雇主','先付款试试','找朋友代付'],['Do not pay; verify the employer','Pay to test it','Ask a friend to pay'],'预付费才发工资是警讯。','An advance fee to receive wages is a warning sign.');});
  add('scam-return','scam',2,r=>{let a=100*R(r,1,20),m=R(r,3,10);return scenario(`陌生群保证一周把 ${rm(a)} 变 ${rm(a*m)}。怎么办？`,`A stranger guarantees ${rm(a)} becomes ${rm(a*m)} in a week. What now?`,['拒绝并核实资质','借钱加入','先转一半'],['Decline and verify credentials','Borrow and join','Transfer half first'],'极高且保证的回报是警讯。','Extreme guaranteed gains are a red flag.');});
  // investing
  add('investment-gain','invest',2,r=>{let a=100*R(r,5,25),p=R(r,3,9),v=a*p/100;return num(`假设投资 ${rm(a)} 上涨 ${p}%，不计费用，赚多少？`,`Hypothetical ${rm(a)} investment rises ${p}%, no fees. Gain?`,v,a+v,2*v,`${a} × ${p}% = ${rm(v)}。`,`${a} × ${p}% = ${rm(v)}.`);});
  add('investment-loss','invest',2,r=>{let a=100*R(r,5,25),p=5*R(r,1,4),v=a*(100-p)/100;return num(`假设投资 ${rm(a)} 下跌 ${p}%，无费用，价值剩？`,`Hypothetical ${rm(a)} investment falls ${p}%, no fees. New value?`,v,a-v,a+(a-v),`${a} × ${100-p}% = ${rm(v)}。`,`${a} × ${100-p}% = ${rm(v)}.`);});
  add('compound-two','invest',3,r=>{let a=1000*R(r,1,6),p=R(r,2,6),v=a*(1+p/100)**2;return num(`假设 ${rm(a)} 年复利 ${p}%，两年后本息（无费用）？`,`Hypothetical ${rm(a)} compounded yearly at ${p}% for 2 years, no fees. Total?`,v,a*(1+2*p/100),a*(1+p/100),`${a} × (1 + ${p}%)² = ${rm(v)}。`,`${a} × (1 + ${p}%)² = ${rm(v)}.`);});
  add('invest-fee','invest',3,r=>{let a=100*R(r,5,15),g=10*R(r,3,8),f=R(r,5,15);return num(`投资 ${rm(a)}，赚 ${rm(g)}，费用 ${rm(f)}。净收益？`,`Invest ${rm(a)}, gain ${rm(g)}, fee ${rm(f)}. Net gain?`,g-f,g,g+f,`${g} − ${f} = ${rm(g-f)}。`,`${g} − ${f} = ${rm(g-f)}.`);});
  // banking
  add('bank-balance','bank',1,r=>{let a=100*R(r,2,10),b=10*R(r,1,9);return num(`银行余额 ${rm(a)}，提款 ${rm(b)}，剩多少？`,`Bank balance ${rm(a)}, withdraw ${rm(b)}. Left?`,a-b,a+b,a,`${a} − ${b} = ${rm(a-b)}。`,`${a} − ${b} = ${rm(a-b)}.`);});
  add('ewallet','bank',1,r=>{let a=10*R(r,3,10),b=R(r,5,20),c=R(r,3,9);return num(`电子钱包 ${rm(a)}，充值 ${rm(b)}，付款 ${rm(c)}。余额？`,`E-wallet ${rm(a)}, top up ${rm(b)}, pay ${rm(c)}. Balance?`,a+b-c,a+b,a-c,`${a} + ${b} − ${c} = ${rm(a+b-c)}。`,`${a} + ${b} − ${c} = ${rm(a+b-c)}.`);});
  add('transfer-fee','bank',2,r=>{let a=10*R(r,5,30),f=R(r,1,5);return num(`转账 ${rm(a)}，另扣手续费 ${rm(f)}。账户扣多少？`,`Transfer ${rm(a)} plus ${rm(f)} fee. Total debited?`,a+f,a,a-f,`${a} + ${f} = ${rm(a+f)}。`,`${a} + ${f} = ${rm(a+f)}.`);});
  // credit and debt
  add('installment-total','credit',2,r=>{let a=10*R(r,3,15),n=R(r,3,12);return num(`分 ${n} 期，每期 ${rm(a)}，无其他费用。总还款？`,`${n} instalments of ${rm(a)}, no other fees. Total repaid?`,a*n,a*(n+1),a*(n-1),`${a} × ${n} = ${rm(a*n)}。`,`${a} × ${n} = ${rm(a*n)}.`);});
  add('credit-interest','credit',3,r=>{let a=100*R(r,2,10),p=R(r,3,9),v=a*p/100;return num(`假设借 ${rm(a)}，一年单利 ${p}%，无费用。利息？`,`Hypothetical ${rm(a)} loan, ${p}% simple interest for one year, no fees. Interest?`,v,a+v,v*2,`${a} × ${p}% = ${rm(v)}。`,`${a} × ${p}% = ${rm(v)}.`);});
  add('debt-balance','credit',1,r=>{let a=100*R(r,3,10),b=50*R(r,1,4);return num(`欠 ${rm(a)}，偿还本金 ${rm(b)}。剩余本金？`,`Owe ${rm(a)}, repay ${rm(b)} of principal. Principal left?`,a-b,a+b,a,`${a} − ${b} = ${rm(a-b)}。`,`${a} − ${b} = ${rm(a-b)}.`);});
  add('credit-compare','credit',3,r=>{let m=100*R(r,3,10),f=10*R(r,2,8),v=m+f;return num(`现金价 ${rm(m)}，分期总款 ${rm(v)}。分期贵多少？`,`Cash price ${rm(m)}, instalment total ${rm(v)}. Extra cost?`,f,v,m,`${v} − ${m} = ${rm(f)}。`,`${v} − ${m} = ${rm(f)}.`);});
  // inflation
  add('price-rise','inflation',2,r=>{let a=20*R(r,2,20),p=5*R(r,1,4),v=a*(1+p/100);return num(`商品 ${rm(a)} 涨价 ${p}%。新价？`,`Item ${rm(a)} rises ${p}%. New price?`,v,a*(1-p/100),a*p/100,`${a} × (1 + ${p}%) = ${rm(v)}。`,`${a} × (1 + ${p}%) = ${rm(v)}.`);});
  add('inflation-rate','inflation',3,r=>{let a=100*R(r,1,8),p=5*R(r,1,5),b=a*(1+p/100);return num(`一篮商品从 ${rm(a)} 涨到 ${rm(b)}。涨幅？`,`A basket rises from ${rm(a)} to ${rm(b)}. Percentage increase?`,p,p+5,p+10,`(${b} − ${a}) ÷ ${a} = ${p}% 。`,`(${b} − ${a}) ÷ ${a} = ${p}%.`,pct);});
  add('buying-power','inflation',2,r=>{let a=5*R(r,1,5),b=a*2,n=R(r,3,10),m=b*n;return num(`商品由 ${rm(a)} 涨到 ${rm(b)}，${rm(m)} 现在能买几件？`,`Price rises from ${rm(a)} to ${rm(b)}. How many can ${rm(m)} buy now?`,n,2*n,n+1,`${m} ÷ ${b} = ${n}。`,`${m} ÷ ${b} = ${n}.`,unit);});
  add('price-difference','inflation',1,r=>{let a=R(r,5,60),b=R(r,2,8);return num(`去年午餐 RM${a}，今年 RM${a+b}。多花多少？`,`Lunch cost RM${a} last year, RM${a+b} now. Extra cost?`,b,b+1,b+2,`${a+b} − ${a} = ${rm(b)}。`,`${a+b} − ${a} = ${rm(b)}.`);});
  return list;
})();
