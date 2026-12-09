# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: .features-gen/root/SearchByDealer/Paging.feature.spec.js >> Search results pagination >> Go to the next page
- Location: .features-gen/root/SearchByDealer/Paging.feature.spec.js:46:3

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('#results tbody tr')
Expected: 5
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" locator('#results tbody tr') with timeout 5000ms
  - waiting for locator('#results tbody tr')
    14 × locator resolved to 0 elements
       - unexpected value "0"

```

# Page snapshot

```yaml
- generic [ref=f1e1]:
  - heading "Dealer directory" [level=1] [ref=f1e2]
  - generic [ref=f1e3]:
    - generic [ref=f1e4]:
      - text: Dealer name
      - textbox "Dealer name" [ref=f1e5]: central
    - generic [ref=f1e6]:
      - text: VIN
      - textbox "VIN" [ref=f1e7]
    - button "Search" [ref=f1e8]
    - button "Reset" [ref=f1e9]
    - button "Export" [ref=f1e10]
  - paragraph [ref=f1e11]:
    - generic [ref=f1e12]:
      - text: Items per page
      - combobox "Items per page" [ref=f1e13]:
        - option "5" [selected]
        - option "10"
        - option "25"
        - option "50"
        - option "100"
    - button "Next page" [active] [ref=f1e14]
    - generic [ref=f1e15]: Page 1
    - generic [ref=f1e16]: 0 rows
  - paragraph [ref=f1e17]: No results yet.
  - paragraph
```

# Test source

```ts
  38  | }
  39  | 
  40  | Given("the following dealer contracts:", async ({ page }, table: DataTable) => {
  41  | 	await openHome(page, {
  42  | 		companies: table.hashes().map((row) => ({
  43  | 			name: row["company name"],
  44  | 			vin: row.vin,
  45  | 		})),
  46  | 		branches: {},
  47  | 	});
  48  | });
  49  | 
  50  | Given("I am a user on the home page", async ({ page }) => {
  51  | 	await openHome(page);
  52  | });
  53  | 
  54  | Given(
  55  | 	"the company {string} has {string} branches",
  56  | 	async ({ page }, company: string, count: string) => {
  57  | 		directoryOf(page).branches[company] = Array.from(
  58  | 			{ length: Number(count) },
  59  | 			(_, index) => ({ name: `Central Auto ${index + 1}`, vin: "" }),
  60  | 		);
  61  | 	},
  62  | );
  63  | 
  64  | Given(
  65  | 	"the company {string} has the following branches:",
  66  | 	async ({ page }, company: string, table: DataTable) => {
  67  | 		directoryOf(page).branches[company] = table.hashes().map((row) => ({
  68  | 			name: row.Branch,
  69  | 			vin: "",
  70  | 		}));
  71  | 	},
  72  | );
  73  | 
  74  | Given(
  75  | 	"the company {string} is in the directory",
  76  | 	async ({ page }, name: string) => {
  77  | 		await openHome(page, { companies: [{ name, vin: "" }], branches: {} });
  78  | 	},
  79  | );
  80  | 
  81  | When("I search {string}", async ({ page }, query: string) => {
  82  | 	await searchFrom(page, query);
  83  | });
  84  | 
  85  | When("I search by dealer name {string}", async ({ page }, name: string) => {
  86  | 	await searchFrom(page, name);
  87  | });
  88  | 
  89  | When("I search by VIN {string}", async ({ page }, vin: string) => {
  90  | 	await page.getByLabel("VIN").fill(vin);
  91  | 	await page.getByRole("button", { name: "Search" }).click();
  92  | });
  93  | 
  94  | When("I reset the search", async ({ page }) => {
  95  | 	await page.getByRole("button", { name: "Reset" }).click();
  96  | });
  97  | 
  98  | When(
  99  | 	"I want to display {string} items per page",
  100 | 	async ({ page }, size: string) => {
  101 | 		await page.getByLabel("Items per page").selectOption(size);
  102 | 	},
  103 | );
  104 | 
  105 | When("I display {string} items per page", async ({ page }, size: string) => {
  106 | 	await page.getByLabel("Items per page").selectOption(size);
  107 | });
  108 | 
  109 | When("I go to the next page", async ({ page }) => {
  110 | 	await page.getByRole("button", { name: "Next page" }).click();
  111 | });
  112 | 
  113 | When("I am on the search page", async ({ page }) => {
  114 | 	await openHome(page);
  115 | });
  116 | 
  117 | When("I take a screenshot of the results", async ({ page, $testInfo }) => {
  118 | 	await $testInfo.attach("results", {
  119 | 		body: await page.locator("#results").screenshot(),
  120 | 		contentType: "image/png",
  121 | 	});
  122 | });
  123 | 
  124 | When("I click the export button", async ({ page }) => {
  125 | 	await page.getByRole("button", { name: "Export" }).click();
  126 | });
  127 | 
  128 | Then(
  129 | 	"the results are displayed with {string} items per page",
  130 | 	async ({ page }, size: string) => {
  131 | 		await expect(page.getByLabel("Items per page")).toHaveValue(size);
  132 | 	},
  133 | );
  134 | 
  135 | Then(
  136 | 	"I see {string} rows in the results table",
  137 | 	async ({ page }, count: string) => {
> 138 | 		await expect(page.locator("#results tbody tr")).toHaveCount(Number(count));
      |                                                   ^ Error: expect(locator).toHaveCount(expected) failed
  139 | 	},
  140 | );
  141 | 
  142 | Then("the dealer name field is empty", async ({ page }) => {
  143 | 	await expect(page.getByLabel("Dealer name")).toHaveValue("");
  144 | });
  145 | 
  146 | Then("the VIN field is empty", async ({ page }) => {
  147 | 	await expect(page.getByLabel("VIN")).toHaveValue("");
  148 | });
  149 | 
  150 | Then("the results table is not visible", async ({ page }) => {
  151 | 	await expect(page.locator("#results")).toBeHidden();
  152 | });
  153 | 
  154 | Then("I am redirected to {string} page", async ({ page }, path: string) => {
  155 | 	await expect(page).toHaveURL(new URL(path, "http://127.0.0.1:4173").href);
  156 | });
  157 | 
  158 | Then("the message {string} is displayed", async ({ page }, message: string) => {
  159 | 	await expect(page.locator("#message")).toHaveText(message);
  160 | });
  161 | 
```