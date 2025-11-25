# Master's Thesis - IoT Health Sui

Privacy-Preserving IoT Data Marketplace with Sui Blockchain and SEAL Encryption

## Prerequisites

### Install Quarto

1. **macOS** (using Homebrew):
   ```bash
   brew install --cask quarto
   ```

2. **Direct Download**:
   - Visit: https://quarto.org/docs/get-started/
   - Download and install for your platform

3. **Verify Installation**:
   ```bash
   quarto --version
   ```

### Install LaTeX (Required for PDF generation)

**macOS**:
```bash
# Install BasicTeX (lightweight, ~100MB)
brew install --cask basictex

# Or install full MacTeX (large, ~4GB)
brew install --cask mactex

# After installation, update PATH
eval "$(/usr/libexec/path_helper)"

# Install required packages
sudo tlmgr update --self
sudo tlmgr install collection-fontsrecommended
sudo tlmgr install collection-latexextra
```

## Quick Start

### Preview the Thesis (Live Reload)

```bash
cd thesis
quarto preview
```

This will:
- Open a browser window with the rendered HTML
- Auto-reload when you save changes
- Show Mermaid diagrams rendered

### Render to PDF

```bash
cd thesis
quarto render
```

Output will be in `_output/Master-s-Thesis---IoT-Health-Sui.pdf`

### Render Specific Format

```bash
# HTML only
quarto render --to html

# PDF only
quarto render --to pdf
```

## Project Structure

```
thesis/
├── _quarto.yml                 # Main configuration
├── index.qmd                   # Title page, abstract, acknowledgments
├── chapters/
│   └── 01-introduction.qmd     # Chapter 1: Introduction
├── references.bib              # Bibliography (BibTeX format)
├── references.qmd              # References page
├── images/                     # Manual images (if needed)
└── _output/                    # Generated output (git-ignored)
```

## Configuration

### Academic Formatting

Edit `_quarto.yml` to customize:

```yaml
format:
  pdf:
    geometry:
      - top=3cm      # Top margin
      - bottom=3cm   # Bottom margin
      - left=3.5cm   # Left margin (binding side)
      - right=2.5cm  # Right margin
    fontsize: 12pt
    linestretch: 1.5  # Line spacing
```

### Greek Language Support

If you need Greek text, add to `_quarto.yml`:

```yaml
format:
  pdf:
    include-in-header:
      text: |
        \usepackage{fontspec}
        \usepackage[greek,english]{babel}
```

Then use in text:
```markdown
\textgreek{Ελληνικό κείμενο}
```

## Writing Tips

### Citations

In `references.bib`, add entries:
```bibtex
@article{key2024,
  title={Title},
  author={Author},
  journal={Journal},
  year={2024}
}
```

In text, cite with:
```markdown
According to [@key2024], ...
Multiple citations [@key1; @key2]
```

### Cross-References

Label sections, figures, tables:
```markdown
# Introduction {#sec-intro}

See @sec-intro for details.

![Caption](image.png){#fig-example}

See @fig-example shows...
```

### Mermaid Diagrams

```markdown
```{mermaid}
%%| label: fig-diagram
%%| fig-cap: "Your caption here"
%%| fig-width: 6.5

graph TD
    A --> B
```
```

### Math Equations

Inline: `$E = mc^2$`

Block:
```markdown
$$
\text{Root}_n = H(\text{Root}_{n-1} \parallel H(\text{Batch}_n))
$$
```

### Code Blocks

```markdown
```python
def hello():
    print("Hello, World!")
```
```

### Tables

```markdown
| Column 1 | Column 2 |
|----------|----------|
| Data 1   | Data 2   |

: Table caption {#tbl-example}
```

## Adding New Chapters

1. Create new file: `chapters/02-related-work.qmd`

2. Add to `_quarto.yml`:
```yaml
book:
  chapters:
    - index.qmd
    - chapters/01-introduction.qmd
    - chapters/02-related-work.qmd  # New chapter
    - references.qmd
```

3. Write chapter with heading:
```markdown
# Related Work {#sec-related-work}

Content here...
```

## Troubleshooting

### Mermaid Not Rendering in PDF

If Mermaid diagrams don't appear:

1. **Check Quarto version** (need >= 1.3):
   ```bash
   quarto --version
   ```

2. **Install Chromium** (for Mermaid rendering):
   ```bash
   quarto install chromium
   ```

3. **Manual export** (if automatic fails):
   ```bash
   npm install -g @mermaid-js/mermaid-cli
   mmdc -i diagram.mmd -o diagram.pdf
   ```

### LaTeX Errors

If you get LaTeX package errors:
```bash
sudo tlmgr install <package-name>
```

Common packages:
```bash
sudo tlmgr install caption
sudo tlmgr install fancyvrb
sudo tlmgr install framed
sudo tlmgr install footnotebackref
```

### Preview Not Opening

Check if port 4848 is available:
```bash
quarto preview --port 5000
```

## Useful Commands

```bash
# Check Quarto installation
quarto check

# List available formats
quarto render --help

# Clean output directory
rm -rf _output

# Watch for changes (alternative to preview)
quarto render --watch
```

## Resources

- **Quarto Documentation**: https://quarto.org/docs/
- **Quarto Books**: https://quarto.org/docs/books/
- **Academic Writing Guide**: https://quarto.org/docs/authoring/
- **Citation Guide**: https://quarto.org/docs/authoring/footnotes-and-citations.html
- **Mermaid Diagrams**: https://mermaid.js.org/
- **BibTeX Format**: http://www.bibtex.org/

## Next Steps

1. **Install Quarto and LaTeX** (see Prerequisites above)
2. **Test rendering**: `quarto preview` in thesis directory
3. **Check PDF output**: `quarto render` and open `_output/*.pdf`
4. **Customize formatting** in `_quarto.yml` to match university requirements
5. **Add remaining chapters** as separate `.qmd` files
6. **Import diagrams** from `../diagrams/` directory
7. **Add citations** to `references.bib` as you write

## Current Status

✅ Basic structure created
✅ Introduction chapter with Mermaid diagram
✅ Academic formatting configured
✅ Bibliography system set up
⏳ Remaining chapters to be added
⏳ Import existing diagrams from project
⏳ Customize for university requirements
