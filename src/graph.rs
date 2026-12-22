use crate::model::*;
use std::collections::{BTreeMap, BTreeSet, VecDeque};

// Dense indices follow lexical ID order, independently of source or display order.
pub struct Graph<'a> {
    pub nodes: Vec<&'a Node>,
    pub index: BTreeMap<&'a str, usize>,
    pub edges: BTreeMap<(usize, usize), &'a Edge>,
    pub parents: Vec<Vec<usize>>,
    pub children: Vec<Vec<usize>>,
    pub order: Vec<usize>,
}

impl<'a> Graph<'a> {
    pub fn new(nodes: Vec<&'a Node>) -> Self {
        let n = nodes.len();
        let index = nodes
            .iter()
            .enumerate()
            .map(|(i, x)| (x.id.as_str(), i))
            .collect();
        Self {
            nodes,
            index,
            edges: BTreeMap::new(),
            parents: vec![vec![]; n],
            children: vec![vec![]; n],
            order: Vec::new(),
        }
    }
    pub fn id(&self, i: usize) -> &'a str {
        &self.nodes[i].id
    }
    pub fn hard(&self, a: usize, b: usize) -> bool {
        self.edges[&(a, b)].hard()
    }

    pub fn sort(&mut self) -> Result<(), Vec<usize>> {
        for &(a, b) in self.edges.keys() {
            self.parents[b].push(a);
            self.children[a].push(b);
        }
        let mut degree: Vec<_> = self.parents.iter().map(Vec::len).collect();
        let mut ready: BTreeSet<_> = (0..degree.len()).filter(|&i| degree[i] == 0).collect();
        while let Some(i) = ready.pop_first() {
            self.order.push(i);
            for &j in &self.children[i] {
                degree[j] -= 1;
                if degree[j] == 0 {
                    ready.insert(j);
                }
            }
        }
        // Each residual vertex has a residual parent. Follow those backwards
        // until the first repeat, then discard the tail and restore arrow order.
        if let Some(mut i) = degree.iter().position(|&x| x > 0) {
            let mut seen = vec![None; degree.len()];
            let mut path = vec![];
            loop {
                if let Some(start) = seen[i] {
                    path.push(i);
                    let mut cycle = path.split_off(start);
                    cycle.reverse();
                    return Err(cycle);
                }
                seen[i] = Some(path.len());
                path.push(i);
                i = *self.parents[i].iter().find(|&&p| degree[p] > 0).unwrap();
            }
        }
        Ok(())
    }

    pub fn shortest(&self, from: usize, to: usize, hard: bool) -> Option<Vec<usize>> {
        let mut prev = vec![None; self.nodes.len()];
        prev[from] = Some(from);
        let mut queue = VecDeque::from([from]);
        while let Some(mut i) = queue.pop_front() {
            if i == to {
                let mut path = vec![i];
                while i != from {
                    i = prev[i]?;
                    path.push(i);
                }
                path.reverse();
                return Some(path);
            }
            for &j in &self.children[i] {
                if prev[j].is_none() && (!hard || self.hard(i, j)) {
                    prev[j] = Some(i);
                    queue.push_back(j);
                }
            }
        }
        None
    }
}

#[derive(Clone)]
pub struct Bits(Vec<u64>);
impl Bits {
    fn empty(n: usize) -> Self {
        Self(vec![0; n.div_ceil(64)])
    }
    fn insert(&mut self, i: usize) {
        self.0[i / 64] |= 1 << (i % 64);
    }
    pub fn has(&self, i: usize) -> bool {
        self.0[i / 64] & (1 << (i % 64)) != 0
    }
    pub fn count(&self) -> usize {
        self.0.iter().map(|x| x.count_ones() as usize).sum()
    }
    fn include(&mut self, i: usize, set: &Self) {
        self.insert(i);
        for (word, other) in self.0.iter_mut().zip(&set.0) {
            *word |= other;
        }
    }
    fn intersection_size(&self, other: &Self) -> usize {
        self.0
            .iter()
            .zip(&other.0)
            .map(|(a, b)| (a & b).count_ones() as usize)
            .sum()
    }
}

pub struct Closure {
    pub all: Vec<Bits>,
    pub hard: Vec<Bits>,
}
impl Closure {
    fn compute(g: &Graph, forward: bool) -> Self {
        let n = g.nodes.len();
        let mut all = vec![Bits::empty(n); n];
        let mut hard = all.clone();
        for k in 0..n {
            let i = g.order[if forward { k } else { n - 1 - k }];
            let mut a = Bits::empty(n);
            let mut h = Bits::empty(n);
            for &j in if forward {
                &g.parents[i]
            } else {
                &g.children[i]
            } {
                a.include(j, &all[j]);
                let (from, to) = if forward { (j, i) } else { (i, j) };
                if g.hard(from, to) {
                    h.include(j, &hard[j]);
                }
            }
            all[i] = a;
            hard[i] = h;
        }
        Self { all, hard }
    }
}

#[derive(Default)]
pub struct Metric {
    pub depth: usize,
    pub critical_parent: Option<usize>,
    pub remaining_depth: usize,
    pub remaining_parent: Option<usize>,
    pub leverage: usize,
    pub immediate: Vec<usize>,
    pub unresolved: Vec<usize>,
}

pub struct Analysis {
    pub ancestors: Closure,
    pub descendants: Closure,
    pub metrics: Vec<Metric>,
}

impl Analysis {
    pub fn new(g: &Graph) -> Self {
        let ancestors = Closure::compute(g, true);
        let descendants = Closure::compute(g, false);
        let mut frontier = Bits::empty(g.nodes.len());
        for (i, node) in g.nodes.iter().enumerate() {
            if node.open() {
                frontier.insert(i);
            }
        }
        let mut metrics: Vec<_> = g.nodes.iter().map(|_| Metric::default()).collect();
        for &i in &g.order {
            let mut m = Metric::default();
            // Parents are in ID order, so keep the first on equal depth.
            for &p in &g.parents[i] {
                if metrics[p].depth + 1 > m.depth {
                    m.depth = metrics[p].depth + 1;
                    m.critical_parent = Some(p);
                }
                if g.hard(p, i) && frontier.has(p) {
                    m.unresolved.push(p);
                    if metrics[p].remaining_depth + 1 > m.remaining_depth {
                        m.remaining_depth = metrics[p].remaining_depth + 1;
                        m.remaining_parent = Some(p);
                    }
                }
            }
            if frontier.has(i) {
                m.leverage = descendants.hard[i].intersection_size(&frontier);
            }
            metrics[i] = m;
        }
        for i in 0..metrics.len() {
            if let [p] = *metrics[i].unresolved.as_slice()
                && frontier.has(i)
            {
                metrics[p].immediate.push(i);
            }
        }
        Self {
            ancestors,
            descendants,
            metrics,
        }
    }
    pub fn chain(&self, i: usize, remaining: bool) -> Vec<usize> {
        let mut chain: Vec<_> = std::iter::successors(Some(i), |&j| {
            let m = &self.metrics[j];
            if remaining {
                m.remaining_parent
            } else {
                m.critical_parent
            }
        })
        .collect();
        chain.reverse();
        chain
    }
}
