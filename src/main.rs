mod analytics;
mod cli;
mod emit;
mod forecast;
mod graph;
mod load;
mod model;
#[cfg(test)]
mod tests;
mod validate;

use std::{
    io::{self, Write},
    path::Path,
    process::ExitCode,
};

fn main() -> ExitCode {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let (code, output) = cli::run(Path::new("."), &args);
    let result = if code != 0 && !args.iter().any(|a| a == "--json") {
        writeln!(io::stderr().lock(), "{output}")
    } else {
        writeln!(io::stdout().lock(), "{output}")
    };
    if let Err(e) = result
        && e.kind() != io::ErrorKind::BrokenPipe
    {
        return ExitCode::FAILURE;
    }
    ExitCode::from(code)
}
