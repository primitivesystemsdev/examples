import { strict as assert } from "node:assert";
import { fileURLToPath } from "node:url";
import { lstat, readFile, readdir } from "node:fs/promises";
import { hash } from "node:crypto";
import { basename, join, resolve } from "node:path";

const site = "https://primitivesystems.dev";
const index = "/.well-known/agent-skills";
const aliases = {
  "primitive-background-jobs": "/SKILL.md",
  "diagnose-job-retries": "/skills/diagnose-job-retries/SKILL.md",
};
const clients = new Map([["codex", ".agents"], ["claude-code", ".claude"]]);
const args = process.argv.slice(2);
const offline = args[0] === "--offline";
if (offline) args.shift();
const [mode, project, ...targets] = args;
// Exact project installs from GitHub CLI 2.94.0. From 1.48.0, withRepoId
// also pins the entire file written by 2.108.0, including the repository ID.
// This includes all generated metadata. Do not ignore or strip unknown fields.
const githubRef = "1c8d8c0fa3f0806a2dc78775eea4d6eb149e726a";
const implementation = "first-node-csv-worker";
// Raw source copies have no GitHub CLI metadata or release commit.
const workerSource = "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0";
const django = "first-django-worker";
const djangoSource = "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25";
const approval = "approved-job-receipt";
const approvalSource = "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4";
const approval157 = "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747";
const approval148 = "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b";
// Select both files from the reviewed source, never from the installed checklist.
const approvalChecks = new Map([
  [approvalSource, { size: 7490, sha256: "2b7499fda8951b28d74eba509292b28dd3c31edde8f1ba5e03a0323f1be2edfa" }],
  [approval157, { size: 7311, sha256: "fff8fffa1702231fd5d9ffc2dc22c515842e8d30a9cdcf932db87665ba88dfba" }],
  [approval148, { size: 2553, sha256: "e72e196fd95e044e7b23ba1beeab1616c4c323d8e3abc0f790e2566898cc0b9a" }],
]);
const pydantic = "first-pydantic-ai-worker";
const pydanticSource = "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc";
const postgres = "first-postgres-worker";
const postgresSource = "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89";
const typescript = "first-typescript-worker";
const typescriptSource = "6a9944a4c1574b3334de5955fc008d566ff834eed0e9faa50742d1a5fa783b10";
const javascript = "first-javascript-worker";
const javascriptSource = "d7250f109548076f088a73e7074539b8c234be8c7e06c19cfe8bb18a4193ee32";
const python = "first-python-worker";
const pythonSource = "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b";
const previousRef = "8f6e0a1c22a05813a5874589dac04fca12fd3eb0";
const previousWorker = implementation + "@" + previousRef;
const releaseWorkerRef = "264ef394656c39d15d70ad373f37b7743a7a31be";
const releaseWorker = implementation + "@" + releaseWorkerRef;
const worker140Ref = "3ef71ca704c01729cf5f52e17029252ef7c1c2fc";
const worker140 = implementation + "@" + worker140Ref;
const worker150Ref = "b96c2c8d94c9c7cdaf73ae0279e6864da6e80b3a";
const worker150 = implementation + "@" + worker150Ref;
const worker160Ref = "6f426ade07cccdab13e992e48a5dd99c4f54a741";
const worker160 = implementation + "@" + worker160Ref;
const worker161Ref = "d92ffdf158c1d4b8489da6ce2666380d10ac131e";
const worker161 = implementation + "@" + worker161Ref;
const worker170Ref = "dc3d891089a99230e4cf12d26c458ae566381e9a";
const worker170 = implementation + "@" + worker170Ref;
const worker180Ref = "3a580cbc86d1ae1593cc221f2b6396f962a45d27";
const worker180 = implementation + "@" + worker180Ref;
const worker190Ref = "534e444b6ec5ee6e6693484d974293cac0628af3";
const worker190 = implementation + "@" + worker190Ref;
const workerRef = "68d77cadbb8e95343736f5e047e7ab6310befa3d";
const pinnedWorker = implementation + "@" + workerRef;
const taggedWorker = implementation + "@skills-v1.11.0";
const previousWorkerTag = implementation + "@skills-v1.10.0";
const legacyTag = implementation + "@skills-v1.0.1";
const forecast = "first-fastapi-worker";
const forecastSource = "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8";
const previousForecastRef = "50db53f8d287480c61f5c3dd571ea19a34c8548e";
const releaseForecastRef = "fd1b56840aad172ef34a35e027b53aaaa49294f1";
const waitForecastRef = "6a5f6e8ae0cab8fb157c0d2899f8afd0b7b78ff3";
const standaloneForecastRef = "6c2f9ded1c57ded2e94e6a9c85f4452219f444d8";
const approvalForecastRef = "148c67ddc86b4c6aad49a8094ce1ce98913b7b82";
const editableForecastRef = "25fed65ceb413ca22fd320588ea12ecb456d1f66";
const forecastRef = "534e444b6ec5ee6e6693484d974293cac0628af3";
const calculationRef = "c0c98865c6935b6dadf50b9fca12bc23000b610f";
const pinnedForecast = forecast + "@" + calculationRef;
const guides112 = "9e70ede4eef3ab1567b36ca0240359aa7f45ee0a";
const guides113 = "a4062eed725394187d71ed4c7b79816a1f7a12ce";
const guides114 = "9151a0cc2e337bb39be06ed833c7dce0af6264a2";
const guides115 = "e468c1d48883b3864a82cbc10b29fec8a86ce637";
const guides116 = "79c181cd83125861446784131e7aca853a30f7d7";
const guides117 = "bf1c6ba766ce66b83b6e32142b4db3c7a6c1696d";
const guides118 = "8800d7122cbdd03a14dc673cb9f4a569fc12303a";
const guides119 = "177b74af27e7db37629fa8f1ee4560218b68e738";
const guides120 = "0519b5bfbf3d85bc0c60209a27fa8f81e899cce5";
const guides121 = "e9fb9639b8a8b7717fdd76c36bb5f99cda22e191";
const guides122 = "2051452c2abb4de0364ffe7305ead19b773d03f9";
const guides123 = "a6fbdea1405ff03a424fd40a59d3da83f0041d4f";
const guides124 = "1d4ca290eee96e4ee0a0c4acefd8422429becc4a";
const guides125 = "63222517eca4e6791fbdef9304efe8ff0d26ed83";
const guides126 = "fb45144eec3a28daaca860682dd626c4e725a45d";
const guides127 = "ae46968be765a4577c1ed9eb2e9374cc815ded3f";
const guides128 = "d60d3f115d0c3ddbb2736867ce381280052f75ac";
const guides129 = "fceb35aa7c98e2a50b927c4b143e514a0c793ff1";
const guides130 = "fb180ff9bdf385f9ad094418c2cef8fc50155b56";
const guides131 = "99ba210e9deef9ef9806b7b00c817ae5c70b77cf";
const guides132 = "0ed9f8dd3c554dc2d35420c3a279f4fceecbd982";
const guides133 = "cc412ece945e0d97b95ef4268c59c0c6e9ca9896";
const guides134 = "ec9f7388ad5b97fbdb5bd1f9b4cb69041d7020ba";
const guides135 = "f002c846c15d91204f0c83a7a0a183c9e2f27c06";
const guides136 = "940d8d6bbfa08bbfb5722efc3827132f880e0db3";
const guides137 = "7958fa363d41a3a99aecf954b680f02ebc07770e";
const guides138 = "3e464c449a0947c33d06506607312a859641e1cd";
const guides139 = "a5c707171dc189ed91200d9091129af3f9a1a26d";
const guides140 = "4163105b1983a3e8b35299afcff48a388bc57856";
const guides141 = "df99dfee9984d9e5302bfd8a678ff8b420dc6e8b";
const guides142 = "6c74ec3aa776451068edd6de74c29592666f22a5";
const guides143 = "87eb60ac64c47c136470b936711100a8bfb60eb0";
const guides144 = "d9a5f9c1e6ee4dae219cc45d390e6e69fcee69c2";
const guides145 = "4b92c2ced5dc108aadf641fdafb9d49d5ddd09fd";
const guides146 = "6175c2f24b13a33bfbbb9f87a0e81e3489532afa";
const guides147 = "0b5a9e6134edd11edcfcf0a52fdc9aaefaddd4ae";
const guides148 = "fc52429e6555ad75d935feee54ed264aa3e76416";
const guides149 = "c61a24f63b6d7fa58e99e22439ad52ece924ffad";
const guides150 = "72c59e320719ce063c047ab6add305fd5f3c4b35";
const guides151 = "4e4f286ee66088bc152a34d321043675c6d1cff9";
const guides152 = "34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8";
const guides153 = "815a9e4f5939ffeb3825eea5676e4802809ea7ad";
const guides154 = "8967ff467900ed97158f72746c2a035e652755b9";
const guides155 = "2844f9a65b415b469fcde20057f1b53e01878ded";
const guides156 = "07dcf8139bfa14a3fd50f174980e72bed6ba1d0b";
const guides157 = "47d9889ee033aaef69d38627491bc24dd8dd6709";
const guides158 = "d3375a5286f49f19b29100d28a09fa6e4e60cb09";
const guides159 = "66c57734a4958932611ff93790f4c15fbd9ab8c7";
const guides160 = "36e52e7ea4ad8879a5b1e62cfb9c34c33f01c2e2";
const guides161 = "3e40e585a299be2a6765c1b163f53e5ea1a826da";
const guides162 = "d9ded0a0ba77cc338b1241db6f305124e98f57e8";
const guides163 = "3528cab046c93267e6528d25b2e49f7101b54d13";
const guides164 = "463f024ddb6520c0d18bd9a12669a5294f955574";
const guides165 = "477a175fe79eac2cd0ccdc8f0798c83f68ae6815";
const guides166 = "c04a04d381eefabaceac83c7e3271eceb3826db5";
const guides167 = "d011aa8aead8243e354d87e6e7b5112f13c87ac5";
const guides168 = "c822672c80f0efeff066f9ceff031582925aac4f";
const githubCopies = new Map([
  [implementation + "@" + guides168, {
    ref: guides168,
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "61fb33eb92dab50c761afdd37a15710fd641e4e3e4a15f761c65baeccbb4b0dc",
    size: 32723,
    withRepoId: { installed: "d050731596c706c05339a4ebd8a8b4d5db5f610e8bc5c2dfeb0986dc4e03c467", size: 32756 },
  }],
  [implementation + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "a514ddef0dc2155ec5d6a22c95cd0659d8b5582c8fcfdb3d413b4bc35c8bc95c",
    size: 32647,
    withRepoId: { installed: "93735dc5d6959fa7a8f942e0694a45ca4b4294ad7ed065724226447e46859be4", size: 32680 },
  }],
  [forecast + "@" + guides168, {
    ref: guides168,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "9be865d050e9edbc901b715a9843565104da288759395e6e7cabb5ae4fe39cd6",
    size: 32667,
    withRepoId: { installed: "5a23a148cdc55d343d74f26c1cb45bd4bf3c93d86ca2dec1dfecf8d2df6d045a", size: 32700 },
  }],
  [forecast + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "cababc86fe99e6fd472f4323d51c5d85f00e7fa5e96d2eac7f6a61efc1efa710",
    size: 32591,
    withRepoId: { installed: "09ba00d0cfc43c3c060ae1e218591bc841cc9b6f7cbf9b7d6cdc7b54c5ebe853", size: 32624 },
  }],
  [django + "@" + guides168, {
    ref: guides168,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "77c32694d2872ca5206ab32bccf265dc4699b7c9029c4433429bdf9567625c20",
    size: 8253,
    withRepoId: { installed: "5a8dc6d802efdf4649b873557817f383a1fb66ccb8de8e720cfc1f5064ec5249", size: 8286 },
  }],
  [django + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "4d5d929c9efa76899b1c570c9d9576663556d295b12cc8cf42b72805546f3d16",
    size: 8177,
    withRepoId: { installed: "12797295e9b6f08911bc47681508379ce885d01bd2e1424e167a0f3c5386636d", size: 8210 },
  }],
  [approval + "@" + guides168, {
    ref: guides168,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "b843ab8e940b16600fbf1e12a52e1f590755ad4893cd82b9ca117ccba8e53f6e",
    size: 10114,
    withRepoId: { installed: "3afd35028abeddf2d45bcaf33f2ece997761672e26b07aacec011659c555d8d8", size: 10147 },
  }],
  [approval + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "88bbb4361c4fff0a7e0daa2685d2208659b81493c305cc3c7454d3335c957e4f",
    size: 10038,
    withRepoId: { installed: "63c1ebb57918abe8efb219cccb72920c6ba34f075b90136c43628de19715fe92", size: 10071 },
  }],
  [pydantic + "@" + guides168, {
    ref: guides168,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "4765d56053aee747c16034560bb94f6b5635faafb652457a1f9ce7a55c08efd4",
    size: 4752,
    withRepoId: { installed: "acb3c29b6646d4ba3cd3aed893d154d8f68ff37e789d586e02d53f103591f66b", size: 4785 },
  }],
  [pydantic + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "03c96f17fb7fee3e1ecc2d2947e76bc8661ac2acf2ea7f3b92b87b1306ae4883",
    size: 4676,
    withRepoId: { installed: "64b2414016b586f61b0cc08fc6b2697922febe1b4689d20136e1f95ebc9aa9bd", size: 4709 },
  }],
  [postgres + "@" + guides168, {
    ref: guides168,
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "f383cc64a741c31d39e881590b7626b9cf97782396f2abde5c460cd471a3c5e5",
    size: 32727,
    withRepoId: { installed: "b5d9f5c2e3cbe74d9927f074b5ac7052b727ad6ed5390fc8ca6fab25ad87b06f", size: 32760 },
  }],
  [postgres + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "be80fba90996e1593f15d143d0e4c1dcc29fe14401a1430bd116baeed941aa7e",
    size: 32651,
    withRepoId: { installed: "866cd0afab41d1923c2bf4033ef9cda2e2427112ee2ddfbe049061dec6bc26f7", size: 32684 },
  }],
  [typescript + "@" + guides168, {
    ref: guides168,
    source: "9cfaf6bf31588d0cb044d14c6c98e12819031237e249986fe53d2331ed5710e8",
    installed: "162797b9c726448d288445b0919cacb84f34c20faad2e7e50e85f73a3cd0e604",
    size: 10227,
    withRepoId: { installed: "a2e7d73710c30037072e2aad3c497011327a16476a7c7ed603155d539354b719", size: 10260 },
  }],
  [typescript + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "9cfaf6bf31588d0cb044d14c6c98e12819031237e249986fe53d2331ed5710e8",
    installed: "f8867f7d2d6c5436a159ee58dfa1f4d8a7c08a220c23d77aaae1eb7bf3cc0225",
    size: 10151,
    withRepoId: { installed: "1fe12095b4551f26a5f1ce35776ddafe8af3fa932153b079972198799a66de0e", size: 10184 },
  }],
  [python + "@" + guides168, {
    ref: guides168,
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "775d53a6025060d53ad6986f02e77180ed2aafac5a34b0b088842063e92ca372",
    size: 5360,
    withRepoId: { installed: "9084e7e1b3819022fa5b58b8064fa492a7bfce998bfc375140955094695f7ad8", size: 5393 },
  }],
  [python + "@skills-v1.68.0", {
    ref: "refs/tags/skills-v1.68.0",
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "36def33318c14d397fdb41c89a9b8f01d8150a7c8c514bef9c997da96e69981f",
    size: 5284,
    withRepoId: { installed: "6735cca8b2d3c5b9d179714188c3df863c9fadc4a9fbb70f4385aadea42e269b", size: 5317 },
  }],
  [implementation + "@" + guides167, {
    ref: guides167,
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "9b22dc861f64f1487e78b57d578cffa676782ca69e4e67533e8c2338b7c48067",
    size: 32723,
    withRepoId: { installed: "2bbe04124e092df122df37f817171b47ee85cd62331a39c68c74cdd9232f7430", size: 32756 },
  }],
  [implementation + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "178fcdfe5e78117d437b78cac2c6f5dd656ea0381d4acbf30d0a4b4f5144bf0a",
    size: 32647,
    withRepoId: { installed: "5a914a21c60988b783c97e14ead0498eb8d95d17de2a205fa3b25d0c2fade169", size: 32680 },
  }],
  [forecast + "@" + guides167, {
    ref: guides167,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "c93adb5a60192e81a3bd676ee115001885052957b087314e30c044e4be383c62",
    size: 32667,
    withRepoId: { installed: "96ed0ad7251a318fa18df6c17cbc6f7ce16ee81fe524018d28824d20589f8ec1", size: 32700 },
  }],
  [forecast + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "afdc507ee5671d64aecd56e66f4cb9f79d11c2c3afde4b83e3de22874bfdba7f",
    size: 32591,
    withRepoId: { installed: "c1d2d3dcc4adb5680577629e673bcde1e984090a39f75e77bbdd3f595e1b963e", size: 32624 },
  }],
  [django + "@" + guides167, {
    ref: guides167,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "93090d4d32a200d2603f98bfc8725525ddcf714101c4a2f07518cdc77a250205",
    size: 8253,
    withRepoId: { installed: "69ae4bd6bbf712ccb2206ee66ae5da91fd544d2578b7e6162e7fd912daeacd3a", size: 8286 },
  }],
  [django + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "eb693daf3c008e8cda15f35d545d41f5f59225c32379573eb8a1e97c82f30abf",
    size: 8177,
    withRepoId: { installed: "34c2681ef2188b3212ab2e30c1c2ef240af3554bbfd4b05da994f869a6ff7451", size: 8210 },
  }],
  [approval + "@" + guides167, {
    ref: guides167,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "21fea7336cfe7a06c2e3145fb75db9bdda846386627c9a4081d00ab2bea2b5d4",
    size: 10114,
    withRepoId: { installed: "1e7e30a534d7c54056a12ac0af1eb6c2e4cd660a4ebcca854f85dd2f73f47bef", size: 10147 },
  }],
  [approval + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "f548cddcf7c4c3cf5712d7668082770bc15077fd4dfc0750f71a37267f92d0de",
    size: 10038,
    withRepoId: { installed: "06482af276f84048f6ca760858a20f61c08b7e560123263da1742f842868705d", size: 10071 },
  }],
  [pydantic + "@" + guides167, {
    ref: guides167,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "705e470ac93a4bcde25244acabc36e457a837341850b1e676bae57b489fa0c8b",
    size: 4752,
    withRepoId: { installed: "1955b31d48ff5cfe146255a677774bafa977c3798de02b73abf0d6ae82e0e441", size: 4785 },
  }],
  [pydantic + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "cba7541643ff905bc3282008e04c22987f32a5df6e79a0d2ebf574c38f4418c6",
    size: 4676,
    withRepoId: { installed: "3223cd32a2c9ab06aaa642719e1bf0cf76d1dd166d44baa2764446fc9a54a393", size: 4709 },
  }],
  [postgres + "@" + guides167, {
    ref: guides167,
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "5173d2bcafeec8cfef7cb214fd29735ef8fd592956808e43051f1a7687c3f76a",
    size: 32727,
    withRepoId: { installed: "3debba0877f3714ad9a825f3de78d0e7ed1f4a97d42d12a11ad04adbd4d46429", size: 32760 },
  }],
  [postgres + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "4955a677a5348e5fba4831ac56ce28fbe83caa51ed7777147950542babf317ec",
    size: 32651,
    withRepoId: { installed: "441163abe447fe2906eb67972b8aecd3b4041c1a94cf4a6d72b9ac4a3ac5d2de", size: 32684 },
  }],
  [typescript + "@" + guides167, {
    ref: guides167,
    source: "92310de36f7ffd7694ebfe34749c3ea2736daaff97da4320a2e001a432c0b274",
    installed: "c23f12b1f6d980014d69206bc2a63a3d57d70ce2b2ec4f4f47be0462f7c522f1",
    size: 8672,
    withRepoId: { installed: "7d39b20aa5ae0b85355a93e1f58a1956907f9238b904d2a61b9fc30b5f2cdf67", size: 8705 },
  }],
  [typescript + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "92310de36f7ffd7694ebfe34749c3ea2736daaff97da4320a2e001a432c0b274",
    installed: "235587db97700e83ad50a0562d588bc5554eae542ce2ca71ca8610da00e16e63",
    size: 8596,
    withRepoId: { installed: "797d4cdef5f6593b48b5c7ce6a642353eb777c93b6b9503d8aafbf9767ff3646", size: 8629 },
  }],
  [python + "@" + guides167, {
    ref: guides167,
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "97a8f1b6846b5d2a6e89cf0cd4c82688daea28efdd26df31899d08e490d306a9",
    size: 5360,
    withRepoId: { installed: "3474f94e7a837cf3eb7ace1ea706f01e1edaff5b410231af3abf95bbb6659ac9", size: 5393 },
  }],
  [python + "@skills-v1.67.0", {
    ref: "refs/tags/skills-v1.67.0",
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "bb84f4c6692d87bec3266d8f441a8cc444e4a773a665ecf63191c0a9952968e6",
    size: 5284,
    withRepoId: { installed: "6d0cd4131f467a916f9d93cc31c3ea189943ddf19330442175ddfb63b0ba9139", size: 5317 },
  }],
  [implementation + "@" + guides166, {
    ref: guides166,
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "623a5248444b419e83f642e9356577832429483d171c49d29bbd9112eb668a0c",
    size: 32723,
    withRepoId: { installed: "d514153a8a6b2bf9b183ceb9499e8fc08c22b53d5360d69f2f1c7fd6798e0ccf", size: 32756 },
  }],
  [implementation + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "b37e03f518f18395fc3e2a3cacdc7c9b485497575597cca69d07af585812f8ad",
    size: 32647,
    withRepoId: { installed: "0b2bff066e1007d4339b3c2709938bd731ad0d8a236704e0b0af29a8d82d5387", size: 32680 },
  }],
  [forecast + "@" + guides166, {
    ref: guides166,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "2c040047dec333a3a4aa75fdac7a575caf42714b554ade4732d756c1d042fff9",
    size: 32667,
    withRepoId: { installed: "dc5c447b8d69c7b144154dab9c8f574d93c53088a08f998371d1a8c43af30b24", size: 32700 },
  }],
  [forecast + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "ad581fb228d860d24a808bbd215788be094920bfe819dae42475916335b533ac",
    size: 32591,
    withRepoId: { installed: "07470b17e26ae5bd301181c03a28c1e8fbdfb4a89788d0fd7d6a7d00e9b8477e", size: 32624 },
  }],
  [django + "@" + guides166, {
    ref: guides166,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "3ab884d06caddc8456612ac224a2a8c24b6ce1cf117e7579e9a257922ae68bb3",
    size: 8253,
    withRepoId: { installed: "a7f5f30d0660975671b7b3cbf796dd20462956f287346cad6288a7ee7db9dfa4", size: 8286 },
  }],
  [django + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "32175a4d77a31b1534e575b069f26bd85ff6df7da61a789577d9ac5908f5d08d",
    size: 8177,
    withRepoId: { installed: "8e588f656e3b4bf6c144fbcff4c0bb01ec4ddf0f8faa1e372080c708f21f8462", size: 8210 },
  }],
  [approval + "@" + guides166, {
    ref: guides166,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "d3004fca2696cb9beaee11f646bad022694b596a3de5e40f423017646b8822b6",
    size: 10114,
    withRepoId: { installed: "5612bcfd9fb2a525d83fe025c7c01b008d881df499ba9335567366f848fd112a", size: 10147 },
  }],
  [approval + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "bae592c5d86ec0d6a4b3b24781817f28e06003c6b27a2ef9f15282fda5a87c44",
    size: 10038,
    withRepoId: { installed: "f76711acb8a9f162b078b7cef0286c54a5830a92a5d8f8cacc24c9731edbf451", size: 10071 },
  }],
  [pydantic + "@" + guides166, {
    ref: guides166,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "3b735c2e78a64a6f7947516fd495903dba75712272d5eb34fbd0022d363ad4ef",
    size: 4752,
    withRepoId: { installed: "306afb8025ce29da93f3eebf217b5fafda36d32077f08e2def26fe4cc67ded2d", size: 4785 },
  }],
  [pydantic + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "8aac0f86f8163e125c2b9f89a88288726e4f68f1c6c66cadf58209589e4a8f73",
    size: 4676,
    withRepoId: { installed: "b18ab0e1dae3446f765fe1c50879dbbe1d3fd248cafbb67fcffedc9543db32b7", size: 4709 },
  }],
  [postgres + "@" + guides166, {
    ref: guides166,
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "9614ab540d9c65aa9224e9035534318e29f1d6f72a48172696f0273b08f16c41",
    size: 32727,
    withRepoId: { installed: "c188d2d2d8dde8c867ce32d9e8f0b3c44f137a638d00c41dee86b67fd823c823", size: 32760 },
  }],
  [postgres + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "f3bae8b0562c3c449d6c5297b1d0cbf283a17fb51621688e9e5e72f3ed1f6c89",
    installed: "bf48380eb541cf0ef81ed9f9083ea04c553cbe37d4a12cd7f0dee1f77c002f3c",
    size: 32651,
    withRepoId: { installed: "c01b060e38a3c89686f5bf3d0d7229a40fe3704c762637ae9a5f88ae3578c1ae", size: 32684 },
  }],
  [typescript + "@" + guides166, {
    ref: guides166,
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "8b101886a66c4c55838c490f83a20b3711acc9092b063fc1d01d5f4a0ab10af4",
    size: 5617,
    withRepoId: { installed: "a37faed7404a1fbb9c6856bb2134831f3090006d52fe83036925589a8b34ec9e", size: 5650 },
  }],
  [typescript + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "9f288b2b1ad4a854485ca587d848382db6e54cd62ceaaa78e4e86e4b75827654",
    size: 5541,
    withRepoId: { installed: "8946bd5456cd025b9338c796758d4f235120e3ac4f91762ea456b610347abc60", size: 5574 },
  }],
  [python + "@" + guides166, {
    ref: guides166,
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "5e4a18fbfc6aafd3a42f2dd3ea91665d5c2f57beb75e622066f00db578a398a5",
    size: 5360,
    withRepoId: { installed: "5a3fde8b7c3839c7a9c58c95c5a49ae3080287e54262d8ffb7e3250a363714bb", size: 5393 },
  }],
  [python + "@skills-v1.66.0", {
    ref: "refs/tags/skills-v1.66.0",
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "55da7027d7bd4f55c4d0a36562d77e3b9be926dada058ab09d5b02601039ce11",
    size: 5284,
    withRepoId: { installed: "6155f3dc1aaaea82cf97b0f708659543bea86d8da5e651d3d22942d1ab90d7c4", size: 5317 },
  }],
  [implementation + "@" + guides165, {
    ref: guides165,
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "dc596da7f05d6ab7c784e1d5d499cd4ca469c37c1c7406b08f55c643b3c0f656",
    size: 32723,
    withRepoId: { installed: "3fc59dbfd71a2cac4ac33b200e9bb6009567cf33b67606b22491614575d6c00d", size: 32756 },
  }],
  [implementation + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "a51d830349749c8b46c4c07e25278bae53f4e68c51efbd696fbe5214dd07e5c0",
    installed: "d9b4b8933103d8254ef09f8a4a8b7a4d8014b0e3eecec8d30e11937fe96841d5",
    size: 32647,
    withRepoId: { installed: "819f543fa04cabe99f8bf2637d02c099e68059432c6ecb39b5361780461fe2a7", size: 32680 },
  }],
  [forecast + "@" + guides165, {
    ref: guides165,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "d0d825401aff28dac683df6db759d6612cd1932a3e85b9f861b76bcdebbd2f50",
    size: 32667,
    withRepoId: { installed: "ab4ab03f45d7c8d8376db59d4b68439382c8a6bdde40aa4fddeba7152d94bc4a", size: 32700 },
  }],
  [forecast + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "26b9fb8800564a53e72656ee19d785b50a9f0878225b3a26eb53a15308b1efe3",
    size: 32591,
    withRepoId: { installed: "a9060eebcb148fd3a3842ea6c7c9327179d9d0b8cfd8bfecb5bf89c28c464171", size: 32624 },
  }],
  [django + "@" + guides165, {
    ref: guides165,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "b0c2f63bc577b874822f410d8086ad6c8a67b04329210180132821d59dc41417",
    size: 8253,
    withRepoId: { installed: "bcc2a96e336c0be7eeda75d6b79d939ba8ec2f90902518fee99e178ba23f9480", size: 8286 },
  }],
  [django + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "19a0a742f70ce290032dabc6e9e523c04b881d2436a3f8f3734fa1a1ad7229d1",
    size: 8177,
    withRepoId: { installed: "8313c0726e9488b2016ed92909361a34579fc6b8b0b03470de8eb50d8bd5b164", size: 8210 },
  }],
  [approval + "@" + guides165, {
    ref: guides165,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "fc63b28129ddef0680bc060cd4ad144ed3f4707df63c87db0c1575c69d9bd0ed",
    size: 10114,
    withRepoId: { installed: "4302836025f1f079e348cd988e8ad06cc822ca4cb56ae1f743886eb86dca3341", size: 10147 },
  }],
  [approval + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "8b8cd9c3fe7e476956730c78c639eaa27130219b70fdc6bc5167c5eaf6285668",
    size: 10038,
    withRepoId: { installed: "4a672b4030fcde8e65c2e4b4fec293645e5cf1be27741eb001682debcc3432c8", size: 10071 },
  }],
  [pydantic + "@" + guides165, {
    ref: guides165,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "01daf48cece82b8eafe649a52f46a89314762f7693b786154ed282530c725493",
    size: 4752,
    withRepoId: { installed: "075e5f0d93e25cdfc3eebe4aad5e6a3c54e3a0792e3ec324fb811ce6ead7ffc1", size: 4785 },
  }],
  [pydantic + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "fa2c94888a55006d5200df989c99e49a8fde43b6d74f8c5c7b1c0f3bf180ef6e",
    size: 4676,
    withRepoId: { installed: "ad0653c5f4e4c77551c30442c553c85f18221f1de5435a76fc4a2b67cc0d9639", size: 4709 },
  }],
  [postgres + "@" + guides165, {
    ref: guides165,
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "f93d141454d6dbee312368e88a36abff355f6de1674cf9318c406d7b70f3dbf4",
    size: 32710,
    withRepoId: { installed: "7dfda97995c5ef9fd2e6c365da118f32a5d40b00f605ace6c7313f03a0731813", size: 32743 },
  }],
  [postgres + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "7206f444caff50231a4ee9ce38d02c7b4a90b9890e667130d64c22d7341b8b07",
    size: 32634,
    withRepoId: { installed: "0000b04fff9ca2e1320dd1b3a0cff13af15b814154aa926097d951866498ec2a", size: 32667 },
  }],
  [typescript + "@" + guides165, {
    ref: guides165,
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "f8c67a896b8b88e22a3a2502b3215eb7875693257a8bb91e871770f0759186a6",
    size: 5617,
    withRepoId: { installed: "9271dea18a8b2f5fe7885f866bec22e5a51960d96e542df9430d917bfebcfb5d", size: 5650 },
  }],
  [typescript + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "edd49bf6107793b7f4b14785d2bf943099e73fa71dd5aa3f68ad642cdd24f45a",
    size: 5541,
    withRepoId: { installed: "eba673de0f9a2143145bc3178150f63fe01da49936d91bd2ee6ce221a386ddbb", size: 5574 },
  }],
  [python + "@" + guides165, {
    ref: guides165,
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "403ea5812b7451258c130d14b674178db36529bc17d5c9dbfed5d0abec3f0880",
    size: 5360,
    withRepoId: { installed: "ef49851770302d0a3ae18692474ea9cff4e4d1037a253bcd2949cfac02799607", size: 5393 },
  }],
  [python + "@skills-v1.65.0", {
    ref: "refs/tags/skills-v1.65.0",
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "9917f0344fb8aa130eb111f6df8454b2af5ea48d83e04540a4ee169b5b904295",
    size: 5284,
    withRepoId: { installed: "43ddfe9772a4193689f97ac41c1502ec8f7ad867dc86189f4b315bb3f29d5129", size: 5317 },
  }],
  [implementation + "@" + guides164, {
    ref: guides164,
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "2977668e46ae3c783682099b59b43cff1a6526365718ccc6a7bb2ac71a46fcb8",
    size: 32720,
    withRepoId: { installed: "5b733ba0cbc456d325b182db909fac8edbc0f3a1eb9af23da77c1c66986d74ff", size: 32753 },
  }],
  [implementation + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "e502bb8b326a718f3e410b582f961c4e4660c53c64faae1f84c78fe3bc7215f6",
    size: 32644,
    withRepoId: { installed: "38ab5f53d07848177d3d18da0b5f04481c13248d9031185d1d7ea131d344eb5a", size: 32677 },
  }],
  [forecast + "@" + guides164, {
    ref: guides164,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "11906341fe2585c9ac7113bba8a54da9d44333cd0904547e199808154b6d22f4",
    size: 32667,
    withRepoId: { installed: "7d352a28cfc16d4febd7acf25722efa1d085cb3dae22956790edef2636d2cb3b", size: 32700 },
  }],
  [forecast + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "6f5f6551198bf8ffa076a8a568543e5cdf2f9356dec0311897d6bf6ad063c2d3",
    size: 32591,
    withRepoId: { installed: "87ce59259eb41d5cbd05003ab8cbd0c6b8edd349aa30d4f88557580b7ad30a1c", size: 32624 },
  }],
  [django + "@" + guides164, {
    ref: guides164,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "8b8de716185478383d4c7c26033e2a45c8f0aae0081db12088b25ba55d2e22a5",
    size: 8253,
    withRepoId: { installed: "303000cc5515ad9fb575bb5028f84d7ec3265db74db4735af852e09cb49d2a4c", size: 8286 },
  }],
  [django + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "3f6b934755b8f3b7c45b2a190694d684f74f7a76f91b049432245a25970534d5",
    size: 8177,
    withRepoId: { installed: "b63e4a3f82eb87c832992503a44f9826446e24948cb3fc331a6bbed1e4c9f129", size: 8210 },
  }],
  [approval + "@" + guides164, {
    ref: guides164,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "aa7428fb8cdcaf8e60f1e854b61f0d9132c9c1dfd96594680eb2a2f0eb7a1ea1",
    size: 10114,
    withRepoId: { installed: "0d459be92ccde089a153af1f4f736a3c87020fcd510add5f30ab37c379cef77d", size: 10147 },
  }],
  [approval + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "c8e6df504fb9709dae872ad04fe09c69cfcad870a114500ebc604a8d35dc9cd7",
    size: 10038,
    withRepoId: { installed: "d0eeb0c46ec4b5727c5aecb8612ac651ad096fe900607b19ffbfba696ff3c55a", size: 10071 },
  }],
  [pydantic + "@" + guides164, {
    ref: guides164,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "70fa31c0bd814ac7dedffa6ff90772543e04e00133bf7c6059193628c470addb",
    size: 4752,
    withRepoId: { installed: "04d955c5ae36be7e48f8949f31e0d678bd974399831e4dd626377ad9d9c574f6", size: 4785 },
  }],
  [pydantic + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "51ea9c068db4484189098fc558d46fe554230185e0155781afe2b54328730f84",
    size: 4676,
    withRepoId: { installed: "932815c64dc0f6a2643a0af18ce0d4c3c64b8ed6eabb8c6fec5e24a5aa14244d", size: 4709 },
  }],
  [postgres + "@" + guides164, {
    ref: guides164,
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "964a567b7c824b1c2663df81d22f6caa9fe1ae64ff4bacbad46a2ca159b1000f",
    size: 32710,
    withRepoId: { installed: "bd8457b05693b397886251e5169dbd5cbe78a538a56201d73b2325be5b45cb03", size: 32743 },
  }],
  [postgres + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "f781c907676e6a44d871207b9f28d9aff828229fde8d58fae7c37107fd47814b",
    size: 32634,
    withRepoId: { installed: "d670eae82b5a5155057acc1e1304753b0fb58d7d29dfcb3c6a1b480567b7f464", size: 32667 },
  }],
  [typescript + "@" + guides164, {
    ref: guides164,
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "fd149d77b6d99866d2b2ebbe511d23bd0b02a5686c80923747619a669b20a855",
    size: 5617,
    withRepoId: { installed: "402328537b694bc1f5321c503f366c80abf0cdd3ae8394e861889bbdd8d8e638", size: 5650 },
  }],
  [typescript + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "32a3f7f296a693ab768589de64297f6eb037bb01a7d5d0c7cbb9bd7e3d8d8559",
    size: 5541,
    withRepoId: { installed: "35ab2f110bed0b8abb94d0c09ddc84fb3061d2f34cecca2e34ac31189a18cd09", size: 5574 },
  }],
  [python + "@" + guides164, {
    ref: guides164,
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "88ea278646611f98228359364b1fcd428cc3826b617c7b86c636be49315a8859",
    size: 5360,
    withRepoId: { installed: "33774578026d07b95e715598f1b88c2c771e19ba882efaed054da19d8f6176f0", size: 5393 },
  }],
  [python + "@skills-v1.64.0", {
    ref: "refs/tags/skills-v1.64.0",
    source: "01e06543dc192d27dd10ca76688d1679635a4fd31aabb98567bcdd4f9908fb6b",
    installed: "05969c0f9e79d6df1c9f1403ab2620e314f77cb1fef8d40105bf4631a8689e8f",
    size: 5284,
    withRepoId: { installed: "17099dcbb65313d753b601cd17cc57da4715f7707ece125ae1957b658bfdeb8c", size: 5317 },
  }],
  [implementation + "@" + guides163, {
    ref: guides163,
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "9c003a465105d3bb0648f27eaff8f6efd0b34e05c064440d9286878efec7c550",
    size: 32720,
    withRepoId: { installed: "530de2ea97800ca25de195542340cc07a9a34e49e03c758069e0b0f2f1ef4a18", size: 32753 },
  }],
  [implementation + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "af13578c47a97199f8297dc385cf8b8ea5e93641d12b622cb1f2ec8857fe6660",
    size: 32644,
    withRepoId: { installed: "7ea62fe0200d95333ee09d95b828001f61ad2949c8ee2175b03b0b0cd1d1db85", size: 32677 },
  }],
  [forecast + "@" + guides163, {
    ref: guides163,
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "8662dcf4e7da9a0edb7481da2cf77b2fb40e86ee582b77bb4b4fe5e3d40d0de2",
    size: 32667,
    withRepoId: { installed: "73b731e5f98d4d9443189502ec43d0b6a90ef3edf4fb6606956f1f1eee9f39db", size: 32700 },
  }],
  [forecast + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "d7ddce57b8c5eaef9da76cd99a22fbdff844f60fb14f82a3e4ac2da4236f0cf8",
    installed: "1f7bdacd5a803dca0bbf430af9ae635607955a6c77267a45f99224f0ae58c775",
    size: 32591,
    withRepoId: { installed: "abf9fc99dc132206d6876631aaf3831074d3e95ca3a8536e9e7f54dedad8df8b", size: 32624 },
  }],
  [django + "@" + guides163, {
    ref: guides163,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "15e1ec00dae56eb1b3294fc16be2146d65159ddb50f265f600ac06a8b3cfb310",
    size: 8253,
    withRepoId: { installed: "8fd4cfe26d27a8210816a9ed1a05e61ed99ece5456ca337c7ac4bae73fb96a66", size: 8286 },
  }],
  [django + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "d9713aa1d06b9301ea3cc169793be0d817cf124d41ec931e6d2bb4e41a065af4",
    size: 8177,
    withRepoId: { installed: "da385ec28422c5a6f5ac4a64bf831b13960a78824355df772799b58862434002", size: 8210 },
  }],
  [approval + "@" + guides163, {
    ref: guides163,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "7a7ce9233740b3640983000298e661a91637213d8dd51ded17530f0790b1936e",
    size: 10114,
    withRepoId: { installed: "063d0b526790f7f360fbb9c1ce27abfb50d14a15d4fcc4119ce7af8025d3c6e9", size: 10147 },
  }],
  [approval + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "0f8fc07ebbd2b172169e75198fd116c92ad14f59b36fc4ed76c70eb1c564ea01",
    size: 10038,
    withRepoId: { installed: "c972b70b4855732fca3c0746e189e180b777aa2fefcd29b04d318e0481007fab", size: 10071 },
  }],
  [pydantic + "@" + guides163, {
    ref: guides163,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "0f56c942f8c779acc181d7440fc7776d6a8eff216d2c5e11d34e738c1e505b63",
    size: 4752,
    withRepoId: { installed: "f05abcb82893abe7b4bb2d90468c7eb0dc121b3e4b88758d03d8ec10479d3f43", size: 4785 },
  }],
  [pydantic + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "c9fbee2e9a06c7343da1e43db1088d331c752c26b10a88b9246bf1cdc29f6a60",
    size: 4676,
    withRepoId: { installed: "87b1fe68871a654d9fb88eb24595d62d9e1c86f25a1fc463b51c65878edbb936", size: 4709 },
  }],
  [postgres + "@" + guides163, {
    ref: guides163,
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "11d827648234aa93fbd5a95a847eb8f9f1bdb0b521752c729d44234e46d6ee14",
    size: 32710,
    withRepoId: { installed: "4ba06b85d0efb4a6a7707e4485289cf051f03817b1fe23f2dd4dd62b0333c02b", size: 32743 },
  }],
  [postgres + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "45f0844b1706e0c797bf834e072e3a36d78bc4cf29500294316210da82b65ff8",
    size: 32634,
    withRepoId: { installed: "e7665d514b848daebfd443d994463d86f0f1fe28a680932b1ca7d569eb241d71", size: 32667 },
  }],
  [typescript + "@" + guides163, {
    ref: guides163,
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "66826d713aa18d4c0efc8529f08d571cfb896873e9dd9da9a02339cc10e48acd",
    size: 5617,
    withRepoId: { installed: "025cb4463bd533428f34dc3fedb12515698eae6212a3fe825f10b3d39d209344", size: 5650 },
  }],
  [typescript + "@skills-v1.63.0", {
    ref: "refs/tags/skills-v1.63.0",
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "43a9e391cfd4d7bda35285bd1ef9cd9dc9d1784bb3c149c825706b7fcfc2d225",
    size: 5541,
    withRepoId: { installed: "882c74497569f797eed9af491767059172a41df2e98f1b229445ee29194443ac", size: 5574 },
  }],
  [implementation + "@" + guides162, {
    ref: guides162,
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "4bdf2fb19da16b1333364dd187008036d968578641f1ae0d24308abfbc52e2d4",
    size: 32720,
    withRepoId: { installed: "4d1bf147a40a188833fe02490f4e3b1b12ac69b513115d61cba23b88553ca4c0", size: 32753 },
  }],
  [implementation + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b",
    installed: "6f24c70a655371a787cd4fcb80e11c3a6a96c924a56b2767b654d0935747b731",
    size: 32644,
    withRepoId: { installed: "142685ed790dd910aa7e6a93328aca5eddc23112529231b4d90b976c51c5b453", size: 32677 },
  }],
  [forecast + "@" + guides162, {
    ref: guides162,
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "2bed16d34458df6e5e67bd320f81907cd2f79abe5778472c52fbef6ee9944836",
    size: 32629,
    withRepoId: { installed: "dc3d0ec55ee30c3b0fc2810a0e4c227db85fbdaf22ad26ee55fcb6f931300026", size: 32662 },
  }],
  [forecast + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "e3909aea104b5cb55270bc428c1ff90a59e57a1f80e39dd55a917dc8e95b7d12",
    size: 32553,
    withRepoId: { installed: "a39db7628378472557cd349a27e9b05b3eb1bc2b2a3fdff94da010929ebb3f4e", size: 32586 },
  }],
  [django + "@" + guides162, {
    ref: guides162,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "cc63274f8defc3f993dd28aa3f672d505a4de0405affcb9eed630cedfe4d780a",
    size: 8253,
    withRepoId: { installed: "a5085359035c8128f2febf7d7771374e83ed202547997aef03597cb01b65fd6f", size: 8286 },
  }],
  [django + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "65908766f76ea4c0fe87759b3c882bf3f52fea7cc97c7cde4cef1ad8c61f56ba",
    size: 8177,
    withRepoId: { installed: "d92d881ebe46e9dc4cf1678deacdd9e09f627c5845c56efd029f16cf923f21af", size: 8210 },
  }],
  [approval + "@" + guides162, {
    ref: guides162,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "bbfeb324dcc1a90657d8c235ee3e452b1fd2c48cb75c35a08e8033f45507d3a9",
    size: 10114,
    withRepoId: { installed: "899b35cf0cc28d6fed77beeb79d3bd394ad04098a87a205f5142ba9700fceaa0", size: 10147 },
  }],
  [approval + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "2e663001792daba35b00036888ae2b51be960c435ddc0975042510a6d0f22fa5",
    size: 10038,
    withRepoId: { installed: "80f1972a0c97eb6b865c040b4236c5b44070ba2e6b10aa90dff2a7c0745c2f81", size: 10071 },
  }],
  [pydantic + "@" + guides162, {
    ref: guides162,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "9d1040a01bb3faf337ab1d59a2eb385288256a7cf40de83e6f7d3d5c7ff34135",
    size: 4752,
    withRepoId: { installed: "1b530927379a583bb37cceabe55fe06f16136040dbb45d8a9aa09f5b1c5e90cc", size: 4785 },
  }],
  [pydantic + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "0ff01eb931d90b6e3f4539b44c92c7bbe5a83f83eb96f8c890b3434141c647c2",
    size: 4676,
    withRepoId: { installed: "89924cf777bcfa1cd2f799590f978e5aeef797f417f091c87419117155f9b3a9", size: 4709 },
  }],
  [postgres + "@" + guides162, {
    ref: guides162,
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "f86e2aec775a1b8e015095a9cbbc7408864f37a9e7d7b52aa888053040692a83",
    size: 32710,
    withRepoId: { installed: "cae1b4bc62fa30a3e910f8c8c915f589e34633e88de306a98fd0b2bbb92b1cc5", size: 32743 },
  }],
  [postgres + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890",
    installed: "b2bd4f82cfe037d4c7bae716ff3f3cf501c5048aa6fccb487058bd770d3a97b8",
    size: 32634,
    withRepoId: { installed: "f52b00b5be92af745a497cb68f6176c44c2abfd3a4373e63f8e27d7f299cc1d0", size: 32667 },
  }],
  [typescript + "@" + guides162, {
    ref: guides162,
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "ff38bc44799ff643781313611133e4f6f6a5cb6b34c48b5c4d8dbd1e6c4ec739",
    size: 5617,
    withRepoId: { installed: "b1b671b9ab075e42ffbc49259567c6ac80e8af13aea152086ad1d3313f9f8906", size: 5650 },
  }],
  [typescript + "@skills-v1.62.0", {
    ref: "refs/tags/skills-v1.62.0",
    source: "0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f",
    installed: "d882f2d6000271bef4687f7a655d401c54425dec4596f631c7a92f239bdcbe01",
    size: 5541,
    withRepoId: { installed: "de6366717abf536e56b5b6fd2fe7b72ca6b4147b4052dce62d695ab38d32b8f4", size: 5574 },
  }],
  [implementation + "@" + guides161, {
    ref: guides161,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "3e90cf90cd1ab8e1209dff9367828521c3b282373de034bc49eaff5565908134",
    size: 32685,
    withRepoId: { installed: "d8b4dbb4e7ec41ee009a6de5787513885cf8986fe46f2ee101c1bed467a7605a", size: 32718 },
  }],
  [implementation + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "8379672fff8420191f19949813bc8e8ba1555cb3b3389b62a980d2cdc9f969d2",
    size: 32609,
    withRepoId: { installed: "dc9c7f1309e465898fe905ad1277f105967dc6fd81bc2bfb8cc369041e576f20", size: 32642 },
  }],
  [forecast + "@" + guides161, {
    ref: guides161,
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "15b7aaf701c44679ed4db9674771d43f6a97a1b45cb7bbb16fab25275adf9b87",
    size: 32629,
    withRepoId: { installed: "d8192cb96a4f42c85f9d0da78318180914f2c8539e0d64e055762de4a4622117", size: 32662 },
  }],
  [forecast + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "efd91c29f3400223d51132cffdbb86ef0d1708004d027849f932e01ac250946e",
    size: 32553,
    withRepoId: { installed: "881adef1ad5c104607292c7cfe75e936a45dcd8db7fe048a0719b2bbc02e4985", size: 32586 },
  }],
  [django + "@" + guides161, {
    ref: guides161,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "ff5bc7678d9a7434a4729b6436e04e455e35e836850edbdc3e5b3299bffa6fdc",
    size: 8253,
    withRepoId: { installed: "1efaaf11604d10d0081a8435bf8501969af221acd8268ad6f5f8f2be1a679d32", size: 8286 },
  }],
  [django + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "321f91434bdfdbf33824c7ae1dc3c5052b4f3c72d583e4e586f1f32aab2714a5",
    size: 8177,
    withRepoId: { installed: "24d13056d1d8ede5ebb34c9e8e7b3d304ec649facac5f822eb98554de531f41f", size: 8210 },
  }],
  [approval + "@" + guides161, {
    ref: guides161,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "916cee91c7b3dcc48e575d14df1e9415d564c4cdf461770cb7215553458965d5",
    size: 10114,
    withRepoId: { installed: "549d66009ac26a4a92a0201defdfa1e29399b322ba5bdc345eaac8813a3dfc44", size: 10147 },
  }],
  [approval + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "562b18500e978d32c7ad61eb62b7d4dc80d6371f96b17fa1e540fd1ba29f2fd5",
    size: 10038,
    withRepoId: { installed: "1fbc726becf3c675255bce5f505c8265ddf8f31076a045f97901a94a837f2672", size: 10071 },
  }],
  [pydantic + "@" + guides161, {
    ref: guides161,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "bf622214eae814a5cf2f2dfff0c10669f9cd05d2cf446b767145e5117a33fc63",
    size: 4752,
    withRepoId: { installed: "4336e1849220931e3b55a6c1ea67cabc1db4950710bc96735ccb76cfb1f4d472", size: 4785 },
  }],
  [pydantic + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "cd17b7775548974a8e213cf676123875abc6fc32cfea81237f34fb95918e03a5",
    size: 4676,
    withRepoId: { installed: "47a0912b28e8c616bcaa170b16119af632ef13ccfbc0c1cee67537bae7ff8e4d", size: 4709 },
  }],
  [postgres + "@" + guides161, {
    ref: guides161,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "b00794a35b8ac5be984cef044bcdf20327f7dfba6a09b14682ea8e7f0ef3b09d",
    size: 32688,
    withRepoId: { installed: "cbc625a09654155efc15dec5dfbb135e6210a9d1f07770215dad7aba92646253", size: 32721 },
  }],
  [postgres + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "1871177b1831ed782364015ee5700ca5424dbfd102724384b8e47319f13d7a64",
    size: 32612,
    withRepoId: { installed: "6396f63250bfe74d58a175aeea8fb860e0fb2d81e3e200b2a9ed7f382430a8cf", size: 32645 },
  }],
  [typescript + "@" + guides161, {
    ref: guides161,
    source: "044c6f9618c79ad1afd8b4280a1f040f6aacd684aab8790beb01c9728e149482",
    installed: "0b029d010aff2e1057cb9f368fd9987cfa62c4a0ffbfb78c794fae409c4f095e",
    size: 5608,
    withRepoId: { installed: "5f787ba801f325ad0b0e4a9cba0809123f563f14f27c987b4a1fafdb6e6a16a8", size: 5641 },
  }],
  [typescript + "@skills-v1.61.0", {
    ref: "refs/tags/skills-v1.61.0",
    source: "044c6f9618c79ad1afd8b4280a1f040f6aacd684aab8790beb01c9728e149482",
    installed: "2ec423fa869a31a2b108c7d0bb82640b7fa8316e0d87974bbd77989572423f7f",
    size: 5532,
    withRepoId: { installed: "4d67b7dac6ac92f5245e9ac677f8ae455b57d2cdcdec43eafd25ca9199a666fc", size: 5565 },
  }],
  [implementation + "@" + guides160, {
    ref: guides160,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "851cf70ff91d489d6fe27386abbca4262bd244c85c531246b2dde498a9271375",
    size: 32685,
    withRepoId: { installed: "7bbdb5c662ba05ea49fc5509618108fe4436ff6f0b16d9c2ebc71db2b01977f3", size: 32718 },
  }],
  [implementation + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "d958b57e1f3e8b740f3f83df7e85e8f976f7c94d770f3deb58d683c2a79ba32a",
    size: 32609,
    withRepoId: { installed: "a8b963610064a44a4a1c596e3fa532b7c1619e47b34c47f6dd079cec33049a0a", size: 32642 },
  }],
  [forecast + "@" + guides160, {
    ref: guides160,
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "a3d36279d3e7179e39a43a244f8d148a4d671977cf97ddfe873fc5bf53107809",
    size: 32629,
    withRepoId: { installed: "ed32b7a39a7c109cfe4d43dd76be2095269bb6084f376e061cf5bcf2234c0d2a", size: 32662 },
  }],
  [forecast + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99",
    installed: "208f1ab3f2b0ad20c7396c3664b129e551d88865527032b147bd8272e01dd97e",
    size: 32553,
    withRepoId: { installed: "8c60d7b1b67aa17380867b87ebf4739c7d0fe0545ee7badbb48c9774e6d23c61", size: 32586 },
  }],
  [django + "@" + guides160, {
    ref: guides160,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "d7643d922f0ffdf3dd0ef2b0d76f678754bfc8bc51af0e0a9b2c8f3fa1162014",
    size: 8253,
    withRepoId: { installed: "82a1e6c2078259a9a9ae4756f50f08996dbd4a41eb07eadf5b3533b20ad01d0c", size: 8286 },
  }],
  [django + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "f75d62e378d27d50359ed9d7d48aaa12e2a5b4fca7b3a9a6fd1c9a98c5283fe0",
    size: 8177,
    withRepoId: { installed: "4cd3a6a67032af94fa5c3b33c2f33921196db7316ab2582e06b424918201d896", size: 8210 },
  }],
  [approval + "@" + guides160, {
    ref: guides160,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "9fd11e899e9906a5426cab309b15d3e9cdcb58cea8e8ac39d5851ef890e8fe1e",
    size: 10114,
    withRepoId: { installed: "aa76328975b18188ca0842e8ffecf12a3daab2cc56aa3ffda57cb04616ef8958", size: 10147 },
  }],
  [approval + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "0643776bb0ad0b61faa3567dce5d12131e9c4d26aa42b2bb13f1ef24210aaa3d",
    size: 10038,
    withRepoId: { installed: "53229fcc2e3f0305a302826e83367e99ff035780d5e86871abaab3fab35f9946", size: 10071 },
  }],
  [pydantic + "@" + guides160, {
    ref: guides160,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "2b61003e36ac6d9b5c8677d70a33fc86cce3a243fb8ef1c24d998b509d8836a5",
    size: 4752,
    withRepoId: { installed: "25b7361effb376f2af156cee53794990d8fbddece1bd86b187a058ced8c2213b", size: 4785 },
  }],
  [pydantic + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "645d019df75cf659b388d23265e6813d633b53058dc6fcb34a638e8ed5376ed3",
    size: 4676,
    withRepoId: { installed: "aaa699eba4c186370f2508bd3b4cb2484b6da511adab41eecd8ffa3221417210", size: 4709 },
  }],
  [postgres + "@" + guides160, {
    ref: guides160,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "3462a72ba8b65e2cddd605163e9fc4dd68bb2008e1e795dab5c870f33be0e491",
    size: 32688,
    withRepoId: { installed: "644338bf4bd8de1a3b8e19f2efb300c9478a9055f672a591e994c13efabac517", size: 32721 },
  }],
  [postgres + "@skills-v1.60.0", {
    ref: "refs/tags/skills-v1.60.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "6218b4d1598543947766659eef03567f2f0758a4100e7c1553358a73ae9f7c5b",
    size: 32612,
    withRepoId: { installed: "90554eebf37a3958f95318087d4b68ea06c673e46c4ec9f54eddeda0b31ddcb5", size: 32645 },
  }],
  [implementation + "@" + guides159, {
    ref: guides159,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "6784e972cedc584fb776f514c761e1e75b8dcae10ac529fd7ea6e9ca5382fa5e",
    size: 32685,
    withRepoId: { installed: "cad9c5bd8496482bb32d7a0d8dce654abc7513bf9b0a3515d2e749b33d25729e", size: 32718 },
  }],
  [implementation + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "43f1bce8c134b6e3cb1803c45772f015ed5ac74c4ced270db92b7a778e27f6f2",
    size: 32609,
    withRepoId: { installed: "f62b22757fa3da75138bb3a37b7a633159748839e3001897dab376070bb83a78", size: 32642 },
  }],
  [forecast + "@" + guides159, {
    ref: guides159,
    source: "9401b1c889442a48aade2fb9b4c390c0227c84473d87347da05c035a381d39df",
    installed: "03b13028fd5bd97e65d87cf6e52c5f113a6f89310ee657e666686a8b7c4a2072",
    size: 32683,
    withRepoId: { installed: "dc73933e20570b801410a4524d4ca89311a0e150286cdd046babec97b5d73087", size: 32716 },
  }],
  [forecast + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "9401b1c889442a48aade2fb9b4c390c0227c84473d87347da05c035a381d39df",
    installed: "ad5d770baed88147c648c4e65e44128468e8092d332dd254e959081df2e68f15",
    size: 32607,
    withRepoId: { installed: "6ffb98b634ec91aa88a89d9448dca5336672367f535e4ce8b5bcf62adb5c3ff2", size: 32640 },
  }],
  [django + "@" + guides159, {
    ref: guides159,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "d15c15897641384cd643ad29da5a57a79e8f50afaf2472b38f32e07525512b8d",
    size: 8253,
    withRepoId: { installed: "065bc933b644acb078809baa98d85a0e1953c81c7282caee8f4d94c24575e9e7", size: 8286 },
  }],
  [django + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "9530fc54fa8973cdd05619e4bcdf02fd88d0c45da646c7f6c084f29be2195895",
    size: 8177,
    withRepoId: { installed: "a61f8cef5df621783bb240a1fab5342647d1cd3755a001f55071e62114d610c1", size: 8210 },
  }],
  [approval + "@" + guides159, {
    ref: guides159,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "60b85dc54b8cc1e9abe40489c0cf02a51e70ffac10ecd36e672a564bce11fc11",
    size: 10114,
    withRepoId: { installed: "477bbd98238d87eaf77674f003f06c449f21e9f414d47f56c0cf0c8802272c3c", size: 10147 },
  }],
  [approval + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "2c2206fb8267dcd2c7a19a3229ef83f9f5047743c39565d0522746eefb13a67a",
    size: 10038,
    withRepoId: { installed: "5609253b4018174045182885254f4597ba931d5dc147ce064e99dc19616d3fe2", size: 10071 },
  }],
  [pydantic + "@" + guides159, {
    ref: guides159,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "1d232587c366c2170ef8260c2df43547ff2f2b43f526dbbaef115f9838ab6f43",
    size: 4752,
    withRepoId: { installed: "1cbdc16ee53298a2f86e9be993bef556e72385048c4dff9d14c5f213e28981af", size: 4785 },
  }],
  [pydantic + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "41d5fb1cf8ac231ce047ad4666bec9c4f18dbd0c6fd3fd0c3403704a2edb57a2",
    size: 4676,
    withRepoId: { installed: "a56301afc4edbf384df9f9417fbb35ef86b3d6685787ef67e060beb67b16c871", size: 4709 },
  }],
  [postgres + "@" + guides159, {
    ref: guides159,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "ea637ef6568d0ffc8bd5eac417cb69260bbf1ea6136a0f401e14c0f36e402702",
    size: 32688,
    withRepoId: { installed: "bfaa35851eb6224864827c545ddd95775eee3fa2846147b586ee6acc29794ff4", size: 32721 },
  }],
  [postgres + "@skills-v1.59.0", {
    ref: "refs/tags/skills-v1.59.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "2cb046e9772e79b4d37519f6cd78ebe6bc46d1ed45a7009702ffe62086088a50",
    size: 32612,
    withRepoId: { installed: "df975a9b8ee593964f8931085dc2c1994dafecd81dd7c331f5f3b63ce39dabde", size: 32645 },
  }],
  [implementation + "@" + guides158, {
    ref: guides158,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "4e896ff2067347957d7e0b0787e7b1e9ea98b7d4724c4d913bd4720df4d47c8f",
    size: 32685,
    withRepoId: { installed: "f79e01d8dbb68ad098ccf77b008f0021e13d7e451e6e4cd17b3dfeea4e00ca1f", size: 32718 },
  }],
  [implementation + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "975917c3075028835e146184dfaabcf45f4e7fe3f8520b4a6f2f671c5a684a43",
    size: 32609,
    withRepoId: { installed: "2e9f427d796b45f4df9bff61479748a587d9cc49ea81a1691910d10f9e1c3063", size: 32642 },
  }],
  [forecast + "@" + guides158, {
    ref: guides158,
    source: "e4ce54b9fcb737fb926d63ce982a5ca79caa1e13478a45b84a88d9c2ee76e74e",
    installed: "7dacb203a266932e1a4f1f472aff1e40edc7f8a3682e850ff08f513443576264",
    size: 32431,
    withRepoId: { installed: "8ee48db2df43074afb488c4e8295b4d6be1ac8bdd10716791f2146eec8c993d4", size: 32464 },
  }],
  [forecast + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "e4ce54b9fcb737fb926d63ce982a5ca79caa1e13478a45b84a88d9c2ee76e74e",
    installed: "bc788a9e977661510aed6eb1ee99c4018d5283ff4363b413d64a7b0c323e5c9d",
    size: 32355,
    withRepoId: { installed: "7f83d81a126cf16861d018340877f37eb8b1002c9948d1f72aa441f1129b35d3", size: 32388 },
  }],
  [django + "@" + guides158, {
    ref: guides158,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "9372582afba0f0f448eca1e75062c427c3629a69b1c07912bd874146115b2f20",
    size: 8253,
    withRepoId: { installed: "8f5f7103ed804cc41deafe3c890e8724c207b6b672fd01253617aa16e7dfa58a", size: 8286 },
  }],
  [django + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "c568ce4c585894a54b5c3baf549ec2c504acd792ff329f8f44eb52210bf3f508",
    size: 8177,
    withRepoId: { installed: "459d5ddace42a98e3783ceb4ae29458d62ff4086e6fb6fb10275bc58ad6f0226", size: 8210 },
  }],
  [approval + "@" + guides158, {
    ref: guides158,
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "8fe1a87dec137ac0d901c9a2a32a8bdbdf9a063f825cf89521e9bce8db4b7dac",
    size: 10114,
    withRepoId: { installed: "580fb8e61d39193d7813c5afcf12173c630e5afdedd6cc64cf6bfe1db5c2595b", size: 10147 },
  }],
  [approval + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "2caa7fa8af24af4a03db013e4a8810ce8eca7aa525b747cbbb38ae866eaf95b4",
    installed: "947626ed1fe5ade9230837b8fe612d03a116608f2e6731e38ebef754fb1262b7",
    size: 10038,
    withRepoId: { installed: "33a3394c40252d6e0b47da8b8e3608b63559eefba7c2366dc3a2a14493a3387e", size: 10071 },
  }],
  [pydantic + "@" + guides158, {
    ref: guides158,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "42895ee5f459617e77d5c30b70b0002d2162809d9d0926d8394834f05188ad8f",
    size: 4752,
    withRepoId: { installed: "d1480bf4ae226ddd5e1c1c66318b01619bfe18bfc763ec78fc17f492651c692b", size: 4785 },
  }],
  [pydantic + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "5fc833ae46ff537f399515b3fd239d62cce24864bb3510ebfb754874ff6e97d0",
    size: 4676,
    withRepoId: { installed: "aece40081e5730527c6b612874f272014d53cf873a05186d7b358cfa4178c22b", size: 4709 },
  }],
  [postgres + "@" + guides158, {
    ref: guides158,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "e592cfc4da6fac7944697222232c07f43cd446e54318b1efc8322e4b70fdad90",
    size: 32688,
    withRepoId: { installed: "025a29c61b3eed7cc6b680c3f3d263c56cd70c6f0c49403a30d776c92b5a2744", size: 32721 },
  }],
  [postgres + "@skills-v1.58.0", {
    ref: "refs/tags/skills-v1.58.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "c678bf24ad50facbba98638ece5bb84132df81b4b10bff980b776e02b82dbd78",
    size: 32612,
    withRepoId: { installed: "71dc96d5bca2b772aaf482fdb19dfb292258f896f375f6cab7df8b17bdc05ece", size: 32645 },
  }],
  [implementation + "@" + guides157, {
    ref: guides157,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "343a17d30122e907392ff1478f7ed3048657dcdf1b76b1b8d758eb64113fac47",
    size: 32685,
    withRepoId: { installed: "263ebf6b546aacca807649492f3ee90f91c54eb33725f73c55b2c40b36cc6283", size: 32718 },
  }],
  [implementation + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "05ee7673142999cf68d772717f89e6fcd875228ce0843365263ec8a9c7dba4c6",
    size: 32609,
    withRepoId: { installed: "4c858039fa781a905b153c581d3acc23b849af489fddaf0f60fc8d42a7f53bca", size: 32642 },
  }],
  [forecast + "@" + guides157, {
    ref: guides157,
    source: "e4ce54b9fcb737fb926d63ce982a5ca79caa1e13478a45b84a88d9c2ee76e74e",
    installed: "4f0125878a4f410bd8805a80446034b17b665405d49c164643db97b36d0971a3",
    size: 32431,
    withRepoId: { installed: "48f97c5e003cb16d075a224bc95fc6acb68581a982247056c632b0e588e2feb1", size: 32464 },
  }],
  [forecast + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "e4ce54b9fcb737fb926d63ce982a5ca79caa1e13478a45b84a88d9c2ee76e74e",
    installed: "6e046e766101010a7697d8e91f203562d78cac232a7613be33c09b653fdbf113",
    size: 32355,
    withRepoId: { installed: "fed16cd1480ed4adbab8d4c3a2adf0bf20610804dc1dcc2c5fb3ff279d47502c", size: 32388 },
  }],
  [django + "@" + guides157, {
    ref: guides157,
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "40daa3a1192a486636f51ee2d113586571f4bbaa06e1a7c93e0bccf21e174e45",
    size: 8253,
    withRepoId: { installed: "a5e13c22ba50057c6e180235f6e05ebe8b4718de77b1d3602f029ce6051b34e1", size: 8286 },
  }],
  [django + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "9cf8601a182e6c16fe536b5cd1a83742ff347f098d7111206e9d6342333dda25",
    installed: "28c1f20ddbf60e99baeaa2a223205e114fc4afe9f860f4e3378b6722dcf3015d",
    size: 8177,
    withRepoId: { installed: "9420d3044f7ce3315941186ae7dd9d9ef1da5f99df2db7e2daab5df700f10702", size: 8210 },
  }],
  [approval + "@" + guides157, {
    ref: guides157,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "97027974f70b80d8bb31d6720a086a9c89a94608b7cb8a22457d48def4d6de2d",
    size: 9840,
    withRepoId: { installed: "81c250a1b45bfc0622588d572a34029fafef8300341839ef41b02e81480839bc", size: 9873 },
  }],
  [approval + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "9194f035d9cc3c742d75d1954842e2195158086771794ba78ec06bd5c6e26169",
    size: 9764,
    withRepoId: { installed: "caf62980a7def8a5d6477605b6bbfa3e90a81e3d92cf4569d4660f4559c8fb5b", size: 9797 },
  }],
  [pydantic + "@" + guides157, {
    ref: guides157,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "5f4f60391f4c9db9b4324f502041de3b8a5ceec375f17ef2fbb153465e9d9e3c",
    size: 4752,
    withRepoId: { installed: "9e9948abe27d6b2bd4ef64a8d05773bdc2ca0198c2880853336c5d2bf8d79ed5", size: 4785 },
  }],
  [pydantic + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "a101ed77540a19449cf423eea8fba23170310f43d336da02da2955be3d980b7c",
    size: 4676,
    withRepoId: { installed: "4aff57dbaf3b305f14451d57d69b086377fef317deb55fa8a5526591ecad28a9", size: 4709 },
  }],
  [postgres + "@" + guides157, {
    ref: guides157,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "a75cbda268bf95eb35cd5483288d4ac77a0a4bf055a1315dd1e14c8edec772f2",
    size: 32688,
    withRepoId: { installed: "6ae71c8a52b523de68509a25c1320d1bbf1687efe4bc74cb089a8344784b736c", size: 32721 },
  }],
  [postgres + "@skills-v1.57.0", {
    ref: "refs/tags/skills-v1.57.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "40ff9448c0ee50894860c307d3797e1cd54de37c874f18e8ddc1cb2d27ad90ae",
    size: 32612,
    withRepoId: { installed: "0da3bdc09fa60b8d18de4ae4d16bf6374ed13fb2ca75b8154d719524dd9b849a", size: 32645 },
  }],
  [implementation + "@" + guides156, {
    ref: guides156,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "54150b019592a8a743dd4da0fe89d74490bd58f6cbc0f3a0ebfe37bcf81048c6",
    size: 32685,
    withRepoId: { installed: "a8bddb107d0c4a94cf237c03bae8e9e192c8ba98682129d008df2c150ded34ba", size: 32718 },
  }],
  [implementation + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "9e953051777a3c4cb3209f25e82c0d6767f11db9ea3f2c190116ac17577ec020",
    size: 32609,
    withRepoId: { installed: "c64bbeab1b93b2b7fe10e851498323583628274ba675e1983b60c20f48363873", size: 32642 },
  }],
  [forecast + "@" + guides156, {
    ref: guides156,
    source: "287ab814147255e9b4e6febaf593dc76331212017c8e518cc6a0c9f5d49fce4d",
    installed: "57e2afe717feaa4de31641e1d4af94b4cb02b3aaf1988c6dcb7247815de5ff34",
    size: 32659,
    withRepoId: { installed: "1642b19f7f97327727e3a3f7f8062a98c331968ac560194daa10e3464cf5464a", size: 32692 },
  }],
  [forecast + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "287ab814147255e9b4e6febaf593dc76331212017c8e518cc6a0c9f5d49fce4d",
    installed: "29eecc398c65efc3102c58d4973516d0f433228d9d0cff2c43c430754d8aab8c",
    size: 32583,
    withRepoId: { installed: "9f36c92c089588b8c00017988bab8bc082e76ddcd63ca7dd926a48c17d60a09d", size: 32616 },
  }],
  [django + "@" + guides156, {
    ref: guides156,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "edfaa0db974b9942fe2f837da3190b0b54d0d65b198131aa07ccc65a1b5dcbcc",
    size: 6297,
    withRepoId: { installed: "e153fbeb8b4583834b0d5aff7b83cd28c5534f8b6895aac03b3c6e4185c9255e", size: 6330 },
  }],
  [django + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "934175f6a3eaeb70f9ceb3271b7c0a3d26ae06ed70d6cf3692c710578b669c6d",
    size: 6221,
    withRepoId: { installed: "d015ce1b12e761fa74f9e5fa84c163ca497aff7dd4353178f7f430d49418ca68", size: 6254 },
  }],
  [approval + "@" + guides156, {
    ref: guides156,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "251195efe561b16f94cbeaec7084c5f7de3f79f91ce766b28ff09cb0bfe5b145",
    size: 9840,
    withRepoId: { installed: "95315d864d7ff0d514e6c54c833187d131aa4159247d519b864088a9405d3349", size: 9873 },
  }],
  [approval + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "bcb47e863316b1af720967ef82a2d9ed232cce98f61447bb0e2b90ade731407e",
    size: 9764,
    withRepoId: { installed: "51808a2afad50b3bddcaa9d59e1321ce5b8ddc6bc63d5be6449eded1586fcb15", size: 9797 },
  }],
  [pydantic + "@" + guides156, {
    ref: guides156,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "a03fe60be590696f6cbc4f827c085d7bfb7e5c0ab2c552a64433c3738645379d",
    size: 4752,
    withRepoId: { installed: "d0579038e0bcd886c982bb05f8b370f915fa1ef732c222a9086b24956fe669a8", size: 4785 },
  }],
  [pydantic + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "140a91f24b79aff7649229d3860c9038ac8a917b77885cd4e174be89a67addb1",
    size: 4676,
    withRepoId: { installed: "3d1f497c64509b30c585afb4fa5eded5bda119d9d81c928203e74779cab727a2", size: 4709 },
  }],
  [postgres + "@" + guides156, {
    ref: guides156,
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "3cdc3c40578b5e0110cf99da7495c0546e445ed56f0c6db60532918c77989d80",
    size: 32688,
    withRepoId: { installed: "b5414c41621ed87270c8e9a106165aa84a3603ab587d134ddb10fcb54358c018", size: 32721 },
  }],
  [postgres + "@skills-v1.56.0", {
    ref: "refs/tags/skills-v1.56.0",
    source: "05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e",
    installed: "efdbebc4f47c3648c1216627a0d24a5c7e9855733a1b399fd93476271dbaa6b5",
    size: 32612,
    withRepoId: { installed: "104620fac9ac35f115d057bf3e080f3993e081839840ac07af9439d4b94bb255", size: 32645 },
  }],
  [implementation + "@" + guides155, {
    ref: guides155,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "bbf6fd2ac26f43c8ba5b729523dea1b84e1015a0441ec3ddc8e4133129bb842a",
    size: 32685,
    withRepoId: { installed: "1323e3ed36e21506a38ac7cf2913c26771d3c7e6f519dcb117a7876daa8c0ef4", size: 32718 },
  }],
  [implementation + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "ae40a6b144fb47b7ae698683a2d797010fe0c41bb1d48d24f923ff87cad4e7ca",
    size: 32609,
    withRepoId: { installed: "9828577cb9a10cec79691685e1ada0bca62e9ceb3f1c0b5d007ac3ebd744ef7f", size: 32642 },
  }],
  [forecast + "@" + guides155, {
    ref: guides155,
    source: "287ab814147255e9b4e6febaf593dc76331212017c8e518cc6a0c9f5d49fce4d",
    installed: "be5e0ddbe0dd112a459b15dbcb54dcd64e78dcfdfa9a832b0d797d14c2bacd9f",
    size: 32659,
    withRepoId: { installed: "501c3b734899d7268518fe057df0f27f3d67aed380fba99e58eec0a5c83d5c09", size: 32692 },
  }],
  [forecast + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "287ab814147255e9b4e6febaf593dc76331212017c8e518cc6a0c9f5d49fce4d",
    installed: "98f75454df6a97780372833178982e000563dfc66e959c9724c19eaf245a5a7e",
    size: 32583,
    withRepoId: { installed: "5b6cf4a64fc6ea6d0eb3d758605029a1dbebab1af50e4e2c86557e54abaa443c", size: 32616 },
  }],
  [django + "@" + guides155, {
    ref: guides155,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "e03816677a00ef5fe8868321f01891e6c1c90f622e240001d8cf563659a6f7bb",
    size: 6297,
    withRepoId: { installed: "1315f54371e2fa2007f0cbbd06274e7396043d5a1daaccade265331f4abaa37d", size: 6330 },
  }],
  [django + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "30becd0f03dd2a1fa40c3cb1a12730bb0d5929e31a76f6dab74829c3bef07dc2",
    size: 6221,
    withRepoId: { installed: "36bb86ff8817f3039558ee5841da292228e43cf91b327e336dd54e71f1a05f21", size: 6254 },
  }],
  [approval + "@" + guides155, {
    ref: guides155,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "1200ed182bf4c4a593d3386b2846125dce330ab1b05201b6124fd8008c54eca2",
    size: 9840,
    withRepoId: { installed: "191c94572dc2ee35e13b61c8b91e5fb5d7dc54aeb059768b55be413b4d7a6d20", size: 9873 },
  }],
  [approval + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "43b3a729b7b7d9443e84e30629dd7c5729602360d9326fae7d00d43ce80ff1ca",
    size: 9764,
    withRepoId: { installed: "fc062d03eda5041470f7dacf2f757c770d00fdc812f19eb84878b7b78a400531", size: 9797 },
  }],
  [pydantic + "@" + guides155, {
    ref: guides155,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "cc01b15aa217fe100ebdca34af184aa14662ead5152975b899788cacee1281f4",
    size: 4752,
    withRepoId: { installed: "e8a0e5878965e8660f32afa4dc22a29a3f5524c6fc03ef1f349cd20e7e822454", size: 4785 },
  }],
  [pydantic + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "d7f70895e9c518344c32ded4c8b94b9d31fbb3dcb996c29910d79b9d981e4053",
    size: 4676,
    withRepoId: { installed: "82507480dc9fc25e5e02099bb763aa29ab2fefa7719918557999ec43d1f25549", size: 4709 },
  }],
  [postgres + "@" + guides155, {
    ref: guides155,
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "6d4c9451e10fb4af33abf7167008227ca5424c5550a64b12aa25de651dd80ba3",
    size: 32714,
    withRepoId: { installed: "8a74dd12f765acd8974daa243a6e8a164dbb07ec51e300387fe0eb72545c850d", size: 32747 },
  }],
  [postgres + "@skills-v1.55.0", {
    ref: "refs/tags/skills-v1.55.0",
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "9b70ba61da9a2136decc2ff415dd50e6940967db7a082f4eba9afa4f50d8fd53",
    size: 32638,
    withRepoId: { installed: "3967caddf4f7fd51ad567d9e004f4b085714b0628ba44e46a371aeef9ecf58d0", size: 32671 },
  }],
  [implementation + "@" + guides154, {
    ref: guides154,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "138dedcfce857cf2c2a2561f0102f49596d90b5c9038013c243c07b957ad51fd",
    size: 32685,
    withRepoId: { installed: "93bcae385ff0e3b91d688ff320e2fdf7189fff3d8b4badcd382144f7dbfac760", size: 32718 },
  }],
  [implementation + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "245918f1897127e8202bb98759e16a46b18b557497fe33218e9672b5c7ddfa88",
    size: 32609,
    withRepoId: { installed: "294eb7ca51a15f64c00c7ed141880ae97949701a694f0dc7ee28183bf1403624", size: 32642 },
  }],
  [forecast + "@" + guides154, {
    ref: guides154,
    source: "b8995c079728b211696743ac05500fc886f96ca2b87e11311820b1e44b9e82a6",
    installed: "73946203efbbd05641971e8ed750b5dc1b414e130769e19156e1101a080bdade",
    size: 32694,
    withRepoId: { installed: "3ded06fb6e17b05818731a86a27c636c594d75e2224cdbf95e3b362bd574f766", size: 32727 },
  }],
  [forecast + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "b8995c079728b211696743ac05500fc886f96ca2b87e11311820b1e44b9e82a6",
    installed: "214d34675364933f7a5810787047ee073910f3d52431200e4b606f595fa4c086",
    size: 32618,
    withRepoId: { installed: "f03acc1232d6d9f6b89ac2e17dd42039eed13d666195d6dd219246c8ca6b33b9", size: 32651 },
  }],
  [django + "@" + guides154, {
    ref: guides154,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "d0a7856ad3db4b1d0252af2226205537168db91d186b6e44fcd552fbcf883c90",
    size: 6297,
    withRepoId: { installed: "93074e491d9f57488760df182d7bccd5188725279b07ac2ed06983fee06c93d0", size: 6330 },
  }],
  [django + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "1f3dce00ad8ebc20baca6b25fbcdb839d87526b8b84bcf5c1076eaadac6c9de7",
    size: 6221,
    withRepoId: { installed: "5afd432d5a6de1c8bfc55894a13a6310d768365693c9f4f2b23ea3a31df081d5", size: 6254 },
  }],
  [approval + "@" + guides154, {
    ref: guides154,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "6f93974698b4cadd7174eae8b59221b06c8ef5c80afb3301215d0c36dcce9fff",
    size: 9840,
    withRepoId: { installed: "bc51962b1534baf5e1938fc0003c6cfe41f45c1b00cbf1698ee2508e52db3dc4", size: 9873 },
  }],
  [approval + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "be1849ac68fe79003d8d34d2d3d5a1b1d4d1fa26f77e0eb7f4e8b26385f6e399",
    size: 9764,
    withRepoId: { installed: "92e211e4c0f0f1b981109b2253dea3e8d4539f9247dc9068496d06139b0469f2", size: 9797 },
  }],
  [pydantic + "@" + guides154, {
    ref: guides154,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "733f50657df5f08d6303b7e63a6f83ecd4772fee86a24d8a3fc3f0703943e813",
    size: 4752,
    withRepoId: { installed: "ccb1fc30024563ab46b452cef313d59eb5ffd71e17ec5b435d97d71e11cd7221", size: 4785 },
  }],
  [pydantic + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "54b856ff5700fa18083c22a301a591a672dfb11896eb3e80f594b559faf5a024",
    size: 4676,
    withRepoId: { installed: "9d90213bf8fdeedb56688a26fa6dda8ded62ff6d5d0590db5daeda86dd7c1f4a", size: 4709 },
  }],
  [postgres + "@" + guides154, {
    ref: guides154,
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "7dbfca20511c86f75ebfd7a1f0bafad928ee511b340e6b8464f45d3209e37b49",
    size: 32714,
    withRepoId: { installed: "e6bcc11cad252de028725cbf734202bd113b0f8e186d50bfc9e2c5e0ea9af696", size: 32747 },
  }],
  [postgres + "@skills-v1.54.0", {
    ref: "refs/tags/skills-v1.54.0",
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "e4ab0745c2cdacc35c6960a626fdae49b9044b4628ea0b1c8141ee6e66b3351a",
    size: 32638,
    withRepoId: { installed: "1206f018cff9fad51ff988ff2cc588db97715a6d971527336594a668515196e6", size: 32671 },
  }],
  [implementation + "@" + guides153, {
    ref: guides153,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "99a73eaec64f07f466d8b2f1a2ba8c1004634e4b7dc194c6e9871cbfbb2e9463",
    size: 32685,
    withRepoId: { installed: "ac613681b2f34cd164c0bcd1be96833c7a9734a705544d0ec9a0fbd153ec3d58", size: 32718 },
  }],
  [implementation + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "0ece5a5aef3a4d22c2df7f6b91bcb159b92c59515b85ed0474ccb2b878eae863",
    size: 32609,
    withRepoId: { installed: "4021b376696d5e0d0f2e2dd0a672059e07a81dba5f9cda60699ac38a75550f88", size: 32642 },
  }],
  [forecast + "@" + guides153, {
    ref: guides153,
    source: "1433f7ae2b0104f9747dd20ec1d987b908da3ff8a1a4d0a47655b7ee145a37d1",
    installed: "453875c21dcb29ea0e8bde15f553a86ea808db122e4538effe41d6955fed0a0b",
    size: 32718,
    withRepoId: { installed: "d46b821fa0c9493035adf17ebb65391a7292d215a460d9a0bd1c1823dad5aaef", size: 32751 },
  }],
  [forecast + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "1433f7ae2b0104f9747dd20ec1d987b908da3ff8a1a4d0a47655b7ee145a37d1",
    installed: "9d9212bf9378b104afdca3d2deb499a9c2dcf6bb56d1b3868dc48ada710494be",
    size: 32642,
    withRepoId: { installed: "dd92dd035c232dd2dc3ef340703647d7a3eff0432a56ec3d9c797e110552109b", size: 32675 },
  }],
  [django + "@" + guides153, {
    ref: guides153,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "5d2fc34683cf9cf864efda9548964c5b94b48b17f283fc82ee9075d067cc437c",
    size: 6297,
    withRepoId: { installed: "35ebe2a014a2524e4d8354b696a3fc80b1d59e4e7a39585072c07a11306d06c4", size: 6330 },
  }],
  [django + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "11ac61058c77fdf91606c67c7642c693c6e432ebcfe4be5086a2e4a11820ad05",
    size: 6221,
    withRepoId: { installed: "99b5343b4d56dbe1915b010863aab243b679d04f045c09ae17a8811ab7947d64", size: 6254 },
  }],
  [approval + "@" + guides153, {
    ref: guides153,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "ecd5eab31c56c38fc7dbabfc2d608735e3226b8c6ebfffae65cbd5b7a54c5c6a",
    size: 9840,
    withRepoId: { installed: "f92a5549bb70c2c1ae5068c4ccd07c6efa97e49017cca1a6259929815b1b1176", size: 9873 },
  }],
  [approval + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "3566642b85df6ecdaf4aab6149016cb0d5f7e7d721dabb462966c86163d2f452",
    size: 9764,
    withRepoId: { installed: "2a4fca18f0482b4b7d347467e32458bec8530f72a4f72429df828ea46384599d", size: 9797 },
  }],
  [pydantic + "@" + guides153, {
    ref: guides153,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "60ae07b225737ec5f7df8278d8bd3e30bd462a715c3ddc401f24b10612686bcd",
    size: 4752,
    withRepoId: { installed: "8abb6107838c17d6e4bbeb2588eef7cfe68b146709c6ae32b3c6652153e1d47f", size: 4785 },
  }],
  [pydantic + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "92debf24a584b89184b15957d4938acd12973968d8d088a04ee07d4d9eef0eca",
    size: 4676,
    withRepoId: { installed: "32ef14531bf487efdb5d6da575d28ac72149f605f5151e1a2fec0f4d951b1354", size: 4709 },
  }],
  [postgres + "@" + guides153, {
    ref: guides153,
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "63e5d18944129b4492252165d1a157def990b60f5835619c3aa0213d515c52eb",
    size: 32714,
    withRepoId: { installed: "30d6c3aef24acd307b8cf18418cc3527016bf83927c2596c4c04a120920e68b8", size: 32747 },
  }],
  [postgres + "@skills-v1.53.0", {
    ref: "refs/tags/skills-v1.53.0",
    source: "a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266",
    installed: "5227e7a134f5f232e501e687963ebbd2482eb6fc8b1ac349978b69aac46b96ee",
    size: 32638,
    withRepoId: { installed: "5d9b57708471fb9f9ba5fb42b7b2a883b8c7471204422f7928883bd7577c23c5", size: 32671 },
  }],
  [implementation + "@" + guides152, {
    ref: guides152,
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "c72377f4220171b6119f82324bec2e554349b2630b1d26fec823ca4bc3fc70a0",
    size: 32685,
    withRepoId: { installed: "70d7a957138f81bd8630bde6ca3d125a2e34f23815fe30c69f6264e103c9f2d1", size: 32718 },
  }],
  [implementation + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3",
    installed: "7ce0bdbfea4587d7a0b28624883573679aa5008379d38f5a9359eac9e5adb0c1",
    size: 32609,
    withRepoId: { installed: "e9de8c3b7bff706e9355f1e9676baf078c43149320cf61bf79e661dd54a17f3e", size: 32642 },
  }],
  [forecast + "@" + guides152, {
    ref: guides152,
    source: "420cfa7d5160bf50f3942266d802e43f4bb370c8465de378c7a9a90df4a2d22c",
    installed: "9c0f61ab47688dc9c2b5f5d46ffc48a367286d38a310ebf4ed5d85c9d12b62d2",
    size: 32555,
    withRepoId: { installed: "faeda1289dfd164bec7cdd8732745c310bebe7f534012e3df0f86e46bd322a79", size: 32588 },
  }],
  [forecast + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "420cfa7d5160bf50f3942266d802e43f4bb370c8465de378c7a9a90df4a2d22c",
    installed: "15cefc28caa7bb3d8b6b9162aac726f6f4cf837540fc63543771c9dfadf058bc",
    size: 32479,
    withRepoId: { installed: "f3dedfbc3e0d571b71b700501e8087090a8e171d4d859dc706975fc8f612a641", size: 32512 },
  }],
  [django + "@" + guides152, {
    ref: guides152,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "d2286b269d5193b1f1fe55439bc5ba5ce1dc0199647eec76e7343396822fd8dd",
    size: 6297,
    withRepoId: { installed: "733938cbf1aa10b3c8179bcee2cd4eebce2b3391927aad04c18524fc53fc050e", size: 6330 },
  }],
  [django + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "a14f065f32c049dbc95fc8c56ac07abfd616c010fb89923576e35d33c6f85783",
    size: 6221,
    withRepoId: { installed: "8df9f27887bae2465a36a03dec966a9416f3c9fc88e8472a0ae360da28a6e69c", size: 6254 },
  }],
  [approval + "@" + guides152, {
    ref: guides152,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "f3b025403ff14fbe7947e7cf441185caf05364116d58d92d0ae3787e23927a65",
    size: 9840,
    withRepoId: { installed: "231200063c66d73e3f76c0f8bc10a005de6a44ca6d2e817e0d814c98d4a38ed2", size: 9873 },
  }],
  [approval + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "f0f614e926f25fde606bcc1cfbf2f8c2bba737c1a47475a4ff1188675c67078c",
    size: 9764,
    withRepoId: { installed: "034e4090791bbb9f7af0ce79207cfc25ea156f4ab1fc0d74939c56c5ea11cee1", size: 9797 },
  }],
  [pydantic + "@" + guides152, {
    ref: guides152,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "c5793eadf8aa0eada820abe2239e4f6c8397d2afce841f369dc4ec3e9569ebd8",
    size: 4752,
    withRepoId: { installed: "40db43efde1ecd0b334b5a0382c9696ca06368cca156a4f52afc558f9e1c5174", size: 4785 },
  }],
  [pydantic + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "7befc40c036677171a9d57c1d5ae963a41f576df2b278975d73b1ce2aeb6e3b0",
    size: 4676,
    withRepoId: { installed: "1e18724fad7d1e1bf886d452a140f36dda16d9909f86e1dfef8e8d65b714e7ed", size: 4709 },
  }],
  [postgres + "@" + guides152, {
    ref: guides152,
    source: "5c0a8b43c8de21c6438694503f300b4f6afdd147caa94c6dae716c864f587f17",
    installed: "22f3ce2525449956e1a7367a2d99f3423dc2687266a03cc6fab1404f8e9553a2",
    size: 32651,
    withRepoId: { installed: "a0ef13dd38c857dc147da0af92ec959ef7740ff9220933efdeb404325dbb35ed", size: 32684 },
  }],
  [postgres + "@skills-v1.52.0", {
    ref: "refs/tags/skills-v1.52.0",
    source: "5c0a8b43c8de21c6438694503f300b4f6afdd147caa94c6dae716c864f587f17",
    installed: "33733a2da7ab6e13b077c7fe4bdc6244ec8722b5262c964cbf102e52389eea49",
    size: 32575,
    withRepoId: { installed: "be6330f1b8b602b8ebee24e838e0cccd5034485babe59b765d052b435645cf5b", size: 32608 },
  }],
  [implementation + "@" + guides151, {
    ref: guides151,
    source: "1cc3da88656e234f47fbfb0062639a3002f441e89b09c993f17a82e901da9eb6",
    installed: "03cbd0844ccb28102c3b4a71bd8c98dc408f4972b47c30c1eed9cbce62e9f809",
    size: 32676,
    withRepoId: { installed: "8c5eac1b79f6e7ee51f1e1046be1675f06aae81110a367c98f84cab9ebad5f12", size: 32709 },
  }],
  [implementation + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "1cc3da88656e234f47fbfb0062639a3002f441e89b09c993f17a82e901da9eb6",
    installed: "997f959d3f86ba3e538f9089a0edd738a452b9c2290c774d3777f68233aaea22",
    size: 32600,
    withRepoId: { installed: "61cd2d245a3272f713b9be8d1aa679c3932f7cd72e67136fffaa9e5ab30861c1", size: 32633 },
  }],
  [forecast + "@" + guides151, {
    ref: guides151,
    source: "a9bcff8e7c6a49ef68db28d570bd467b86110ed0fcd15c0596b8058d68809543",
    installed: "37c39a9ad30417f3b9e00df02a353e07e7a940079c51fb83e1daaeb824d9ec66",
    size: 32694,
    withRepoId: { installed: "052fc226219cf83aae737e228029b8575755f4104489bd377e7cbc2275040c72", size: 32727 },
  }],
  [forecast + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "a9bcff8e7c6a49ef68db28d570bd467b86110ed0fcd15c0596b8058d68809543",
    installed: "5ad16332c538f25faea9dd468a8796cedcf4ec1a84cbb8203b5037f6a037e4bf",
    size: 32618,
    withRepoId: { installed: "419d1a64f6a542dbd417ac51fba64a63779b8578687535cb20161acf87d86bba", size: 32651 },
  }],
  [django + "@" + guides151, {
    ref: guides151,
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "79afdb932b9d015716b56f958bdf0fbb8f3e3826243ffdfce4ca09da0664740d",
    size: 6297,
    withRepoId: { installed: "1f0b81eb96ac0018a25db4a1ccfc0f118755f237d7a63bb8fbd4c9c9772856c5", size: 6330 },
  }],
  [django + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd",
    installed: "f6b1b7b8e25aa5f32efc7161ba5d3d8d3fe2685964e71304532ed60d53f616ed",
    size: 6221,
    withRepoId: { installed: "28d26ae12e0a3d7918e9489fac0afee612c6ae666c74c41da80e3d66cf641a17", size: 6254 },
  }],
  [approval + "@" + guides151, {
    ref: guides151,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "94e8e0b1e78fdddd8b2762780c34740e3f271e4585703a74c587922b9692a5f2",
    size: 9840,
    withRepoId: { installed: "22510c947f5d88dfcc1708e792e7589afd1eceeb23f23b3b703b6d284b11d054", size: 9873 },
  }],
  [approval + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "3f39d3fba5ef18e10b3bd2aed7a2f6cd142dedebed28c3dcc93b4848e3718a86",
    size: 9764,
    withRepoId: { installed: "3aed87ded9fa42b466da999356a21e04eb41822075665ade65e1baecb7314dc4", size: 9797 },
  }],
  [pydantic + "@" + guides151, {
    ref: guides151,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "1a9452befa809cdaef1fb198d8a4ab438f7bc4f2819a94102369f74a78978398",
    size: 4752,
    withRepoId: { installed: "0b7208e86a0a169c899e6e7c864c83dea18d57f3952e924f1e1104565f8ff51a", size: 4785 },
  }],
  [pydantic + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "d5d111d259a5daef7e960a5fa970d5c7885cd6b180b15620e6c12e5d9a0f2e2f",
    size: 4676,
    withRepoId: { installed: "d53bc3ad50ba540384324ef742d3361adebd6f3107ae9d12cb5afa58b420545f", size: 4709 },
  }],
  [postgres + "@" + guides151, {
    ref: guides151,
    source: "05c2daba12aceb75201ef77b1df8a130d95d58ab310d1779caad127678449133",
    installed: "423a75c83cf21f12a5c3f144ecf8768a065d86d618d5a89e63d747fe7446fbb9",
    size: 32423,
    withRepoId: { installed: "fdf7e910dc981e70493c1e28e177ea032926ee77d0d79ed7dfd923ebb42346b5", size: 32456 },
  }],
  [postgres + "@skills-v1.51.0", {
    ref: "refs/tags/skills-v1.51.0",
    source: "05c2daba12aceb75201ef77b1df8a130d95d58ab310d1779caad127678449133",
    installed: "a0b0d62a9b083395d8df4cea7c370648f66fa6d7cef1d9e60d5bd1ce2b61f530",
    size: 32347,
    withRepoId: { installed: "0260ad628e13969d60bd1b8454b3d2bb8e6740e975940a9395ffb2e693b84b84", size: 32380 },
  }],
  [implementation + "@" + guides150, {
    ref: guides150,
    source: "dabbe89004f07869953324091883b47dff587ed50aa6e885d8bdd2eda0f6641b",
    installed: "4bca9294c22d80186309c57a6ec6f7ad8e8fe72753f001f23ce521b87c6eeb88",
    size: 32720,
    withRepoId: { installed: "cd347fbeb4ed23049c1597fafb204a97a8531ff13c2d33b6b7bcfddf952b6255", size: 32753 },
  }],
  [implementation + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "dabbe89004f07869953324091883b47dff587ed50aa6e885d8bdd2eda0f6641b",
    installed: "176bf9f6a74bc4850ea0f462fffeb54d60dfdad859a70e2f1011143836da1b2c",
    size: 32644,
    withRepoId: { installed: "b81116139af46a33a30efb0115be34e7adc773968fb22c47989a0cd4c2e38828", size: 32677 },
  }],
  [forecast + "@" + guides150, {
    ref: guides150,
    source: "a9bcff8e7c6a49ef68db28d570bd467b86110ed0fcd15c0596b8058d68809543",
    installed: "7746992d11a48af58bd0cc2b892c3fac49b3f234e534848e5840dbad0533f0f7",
    size: 32694,
    withRepoId: { installed: "d47eceb453106724518c3126a8e0650d48fdc107818a775901cb465d9cee07ea", size: 32727 },
  }],
  [forecast + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "a9bcff8e7c6a49ef68db28d570bd467b86110ed0fcd15c0596b8058d68809543",
    installed: "2eaa9db2075cd1e50abcb8443c65f02068d912e21b2ed86cfb6e9fc8cef497f2",
    size: 32618,
    withRepoId: { installed: "8df77a34ae2fc45c0be712d0d6388f98be722225a4476ea1358e519e890244e3", size: 32651 },
  }],
  [django + "@" + guides150, {
    ref: guides150,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "9adbaa113990944b0233df29101a977345e77e24c2a9b5eabae8efa24571396c",
    size: 10933,
    withRepoId: { installed: "7d2ea1c0558c08e3cec278011f06be1373e9cbbbd79c1c7e818a495acb20cb43", size: 10966 },
  }],
  [django + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "3b210eb96583800ccb2ff1ff81ac0c305044462ae6b9eac91d3a502774045a0d",
    size: 10857,
    withRepoId: { installed: "3c53df2fe4f0056e088a060644da073453e56832eb6fe0d0a5fb0fbd3c6b1652", size: 10890 },
  }],
  [approval + "@" + guides150, {
    ref: guides150,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "580ca2290982b3260f7539b5fff4dcdbec01d89b42fd0343ad416d954886d620",
    size: 9840,
    withRepoId: { installed: "9c8051b19fe7d27799e07acb07cca20d98ef5ccdca072146542ad300286b76cb", size: 9873 },
  }],
  [approval + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "c84e8da36b1c19b8ff470e0b4a5cefa26442c0fd3483c8c4c6cd006602de6433",
    size: 9764,
    withRepoId: { installed: "707f02b83084266244ba649644a413b37c2ab6961a10e7eba5691e2bcae43097", size: 9797 },
  }],
  [pydantic + "@" + guides150, {
    ref: guides150,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "b4b78783bfb5578d89b626a282154d2cc5f81fb716aa40bec0a2ef232a251ade",
    size: 4752,
    withRepoId: { installed: "14a54920c16736aa1857da79bc9ec467bfbeae4d78a201b8569242c4ab69c338", size: 4785 },
  }],
  [pydantic + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "e30c274e9a87843664107e07e4726a93eb3f675a8b3a28e08b01756831e6012d",
    size: 4676,
    withRepoId: { installed: "707a6d719f450e77fee471ead8edd7f53844d8af113ddd5f43d4a91eaf58947f", size: 4709 },
  }],
  [postgres + "@" + guides150, {
    ref: guides150,
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "dfdf5dad90131c07600184df45dc0ad38d459c1814e63623bcaf2d3b1eded1f9",
    size: 32608,
    withRepoId: { installed: "17ea72ed67c954dbe97fc3b3db79d5260133498049a4817cea2b09926c9bdcb8", size: 32641 },
  }],
  [postgres + "@skills-v1.50.0", {
    ref: "refs/tags/skills-v1.50.0",
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "35bd4a079a1ce583500cb103c1d893ed49894c68577a7c80b8efe95f93efb06c",
    size: 32532,
    withRepoId: { installed: "e43b57b342b659e638aa2a8602ded763d026e560884e6a6e254d30394c8a7211", size: 32565 },
  }],
  [implementation + "@" + guides149, {
    ref: guides149,
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "8ada489e20391c32eef0e0348b80359f039f74dc043820155112cdd14e522a6d",
    size: 32360,
    withRepoId: { installed: "3d242710302adc1cf86bc16c7ee07ac6e86d80abbe63cef48ec5d1c8bb356679", size: 32393 },
  }],
  [implementation + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "9fc577f4dab3ad8a833570e7b5739538fb5dcffd8fa4a9b3f663bdd965cdfe9e",
    size: 32284,
    withRepoId: { installed: "8d78beb75419496dac46efa375eea4f10da2e5ed0a02210476a236eb7ef86f74", size: 32317 },
  }],
  [forecast + "@" + guides149, {
    ref: guides149,
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "1f0a3e3307d063b8b0b04c9572a262de0cdffb30c9c3bc2b439baa0a42de80b4",
    size: 32717,
    withRepoId: { installed: "e2aa0714804304d4239a6fd9f1adf58e71e0f33bbdc492d269763706e3f697fa", size: 32750 },
  }],
  [forecast + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "b57f8f4ccb964c426b04a2f6e60ba30f9f1c2908f903ae234aac8351d3d1f6f6",
    size: 32641,
    withRepoId: { installed: "230355c529793eda34cfd59102778131fee290e1daa5c132f3fad1ecdf5bd876", size: 32674 },
  }],
  [django + "@" + guides149, {
    ref: guides149,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "0c0cc2c0ef67c64868b2f84bcd9214dd435bcc39372b0be7a86dfd61ac42b56b",
    size: 10933,
    withRepoId: { installed: "78cbf20e38704c936f51e15bc175e4b817894d2416db41899063eea78633d8fd", size: 10966 },
  }],
  [django + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "b4cc0eb09f72875a1fcbb8f992f2eed4103922ce2b9c5427584a11411835f3df",
    size: 10857,
    withRepoId: { installed: "fd7624ce4db5822e853dada4c636990ce71b7a4dc7727e39664c87988bbdbbee", size: 10890 },
  }],
  [approval + "@" + guides149, {
    ref: guides149,
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "d07337d8b41016e4c45526b118b2fd161d011f87e7d7a4ce891cb41290883a5b",
    size: 9840,
    withRepoId: { installed: "4c364b6830db2f3090d4ebfa4012880e118bf111141dd71b713f2558d7f423d4", size: 9873 },
  }],
  [approval + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "420a18fb4770756d44f551135fc65a775d3b75daf7554cecc154217de70c0747",
    installed: "ac6a650c2534f6c996eadfc214c03e7e565135cc125a06b0d7a2776b993dcddf",
    size: 9764,
    withRepoId: { installed: "763d11bddf355e8a81acacc246e6011827bc5bc927f24c386df5c3d2be03f4cd", size: 9797 },
  }],
  [pydantic + "@" + guides149, {
    ref: guides149,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "0d4ce76c8e27dabac325ae720de1d68d6bee84f7e1ba75cbbc7da95d8bcbf975",
    size: 4752,
    withRepoId: { installed: "fec3576e4c47d7d881516ce669e4a07cca4d7d44e6f422aea081959d30fd8b5b", size: 4785 },
  }],
  [pydantic + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "163e69c74a0e005224fbb1b50c73e1d07a067902094970d5300edbdd5ab3fbbc",
    size: 4676,
    withRepoId: { installed: "be7ae648215f259b8fe826a16dd824b55e508628f07a153b517a9bc0f2069a06", size: 4709 },
  }],
  [postgres + "@" + guides149, {
    ref: guides149,
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "5ff6dedd639df6ec997f728e34e87b9df1b093057060c1fb6cd85799a9c0a67a",
    size: 32608,
    withRepoId: { installed: "d1f53b744c8d11f454e572e6e5a46af36cd53e9d670a8259d998cca233948971", size: 32641 },
  }],
  [postgres + "@skills-v1.49.0", {
    ref: "refs/tags/skills-v1.49.0",
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "c46fc48e5c8c815cf9a6f9d8b9851e4f2420c8f5cc3913c7393b54ba0573bf46",
    size: 32532,
    withRepoId: { installed: "681c0372b09dc8d37f53a693ed5afc0043eff221298cfe45de741f7e6c847c65", size: 32565 },
  }],
  [implementation + "@" + guides148, {
    ref: guides148,
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "221cacc3141263510a91c40b7f72dcca9948346c6ebdcc0674bac5be15e77cba",
    size: 32360,
    withRepoId: { installed: "3eb6c39da1fc661c8decc86865f70525b44b6096c45f5ecbae727a48ee6e9c72", size: 32393 },
  }],
  [implementation + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "43507af6b0d0eded5df42919791aae97f41335ea8f43501a0b10d15de993fa4e",
    size: 32284,
    withRepoId: { installed: "2f235e07bc4448dfac14906b686d9238c9b723b992d89e96993bababb0bf9aa1", size: 32317 },
  }],
  [forecast + "@" + guides148, {
    ref: guides148,
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "b7bf414c6f3ec4f1a90e5247c3b9c0649d5a8609fd33c081d6ecb703c99909f1",
    size: 32717,
    withRepoId: { installed: "941d0872d38f67e31c68fd43e404cbb2be19398b34a63bd66bec177d83a318a6", size: 32750 },
  }],
  [forecast + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "50eb122894528673a6e0a5f54a05cc4d201d09cd8cd9dab6db47cfd41b1546a9",
    size: 32641,
    withRepoId: { installed: "c30570eb18e8549d6a2102ed5f8e4d44e4730a5a841ba5d56d520cd21838b359", size: 32674 },
  }],
  [django + "@" + guides148, {
    ref: guides148,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "2b01aaa4765744ce37da69b2196eec19783a0cf4845c9368948478013b604733",
    size: 10933,
    withRepoId: { installed: "36b943d864d7bff41fd39599e6104a1dbfaa08aa47a4ea9178f4c8e4ef3af8f1", size: 10966 },
  }],
  [django + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "40452135d2afdbf0dbbcbd76a0dc5d5a9c38d087c6e18bb00123ee18d7b0be60",
    size: 10857,
    withRepoId: { installed: "510a7864d6bf5e4c033b1652e0d1792e302b06e014e4a06d02023714345ffec8", size: 10890 },
  }],
  [approval + "@" + guides148, {
    ref: guides148,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "142c3c58c29575cb9c40d0458365c18e040386b9ead838a9c9cf4efc11b161ca",
    size: 6130,
    withRepoId: { installed: "3a698777d9ab31288b7b8883b4b721bcc4cacd24d0b7683934cb5c27450be2cd", size: 6163 },
  }],
  [approval + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "33c793988bb1d4e3e541b91a1019a5c144fbe9b87bbac7e90f4e1994414f7dc4",
    size: 6054,
    withRepoId: { installed: "72c8ab02c2bad85224ccf9dfa96cbf003fb757ea0844771cc76641a514f29d31", size: 6087 },
  }],
  [pydantic + "@" + guides148, {
    ref: guides148,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "1dc30ddc2f327c2205aabffd978215e6003363cda0ad45077faf1ae9e8abdc8c",
    size: 4752,
    withRepoId: { installed: "c9936e46473f43ec602b36046c2058aa31551277a6d767d97ad4384b7a33e400", size: 4785 },
  }],
  [pydantic + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "a7e03348b168eb3f61326090d3c7875107f597e5f7f34545e22a973c75035734",
    size: 4676,
    withRepoId: { installed: "f49124e598f812424efcff4ca411f8fe6cbbd87c363d226c3e380d5cf68d5b48", size: 4709 },
  }],
  [postgres + "@" + guides148, {
    ref: guides148,
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "b22b4a8cba61e09cad1cbc86cbaa185c9cde3b1a2d69b5b94411dfd283d3e7b7",
    size: 32608,
    withRepoId: { installed: "54f1f248061e92f4b006ca2d43695d424b0cc7797652750701c5ffec4a530218", size: 32641 },
  }],
  [postgres + "@skills-v1.48.0", {
    ref: "refs/tags/skills-v1.48.0",
    source: "d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929",
    installed: "39058f288140f4bb0063456c5cd805230e509357efbde1143822e71bf60eea97",
    size: 32532,
    withRepoId: { installed: "ebc9f358f2aefc2cd5edfe8e2989c60f4eae42dfbf9ca3ea80b5abb6a571f846", size: 32565 },
  }],
  [implementation + "@" + guides147, {
    ref: guides147,
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "27996c0ab920d6cb883d3507c5448024afbf3de8e30aa3b789ce048f85f96584",
    size: 32360,
  }],
  [implementation + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82",
    installed: "3239edffa9b8e770d3e73e1a70b7e58cd9f6fe84408455ff19c849925044aff4",
    size: 32284,
  }],
  [forecast + "@" + guides147, {
    ref: guides147,
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "f649faa5b674e758c8fe0ac147d2aa53cbdd03526be9406f2d05c44983350c92",
    size: 32717,
  }],
  [forecast + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f",
    installed: "fadd932e86098a77db97dd2efb5168d9e4ab9d4890787218dc929532b7249dcb",
    size: 32641,
  }],
  [django + "@" + guides147, {
    ref: guides147,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "48c8fb60eb81f9519766c6bb92be73f639b2ebd4857d9e3ef4780250704335f5",
    size: 10933,
  }],
  [django + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "71418be5311f00182c006c2e9a5cccaa7cb0c9c3a008203f9d925d178093d6a9",
    size: 10857,
  }],
  [approval + "@" + guides147, {
    ref: guides147,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "dffbbe998e42d3afd61445fff1329d5bcdeb738c19a9f66945e155826870228b",
    size: 6130,
  }],
  [approval + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "3561065553094ae5f37731512459cbf3347a120dc45fa24bb61a8c013b24191b",
    size: 6054,
  }],
  [pydantic + "@" + guides147, {
    ref: guides147,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "8b0ebaff4dedffd0ab70f6ba2bb96049922169852833c9b4179d337de4e262b7",
    size: 4752,
  }],
  [pydantic + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "d110a310dd69aae2f0f487e0f4bf12e424fba9600867312ca226a08615fd7da8",
    size: 4676,
  }],
  [postgres + "@" + guides147, {
    ref: guides147,
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "559513a2327eb619eb6a21c6478778667701244eaf73b39d5b5080d8590ae62b",
    size: 32682,
  }],
  [postgres + "@skills-v1.47.0", {
    ref: "refs/tags/skills-v1.47.0",
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "56948c75512d68c53c38e05f61a2555ddd224297786dc89fa75d8c12ffdf119f",
    size: 32606,
  }],
  [implementation + "@" + guides146, {
    ref: guides146,
    source: "c9dcde40aba1a1b22138b4765ffb749b0cf22cc02afc6d544939afbd2c9e1757",
    installed: "c04f489ca1766dc878545a474baee05e0339028ada0e3a0271cd08d638a8c259",
    size: 32270,
  }],
  [implementation + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "c9dcde40aba1a1b22138b4765ffb749b0cf22cc02afc6d544939afbd2c9e1757",
    installed: "560fa23b3aad239a8d9b1ddb4eaa9cda09a688252b04065215d52b8eeb36c46a",
    size: 32194,
  }],
  [forecast + "@" + guides146, {
    ref: guides146,
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "eaae74da57bfc6c7cd96c9abbafcffd963281a3bcce281d42933399b7b0c44a5",
    size: 32752,
  }],
  [forecast + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "e86a10b8e8da67f58624dacc493283f705242f4d6f3a244ecaa1841ccb2ebd19",
    size: 32676,
  }],
  [django + "@" + guides146, {
    ref: guides146,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "1862c435d996bbc706c59064bad2af830739efbd2065f0261de3fb2418c9bca0",
    size: 10933,
  }],
  [django + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "81c15269bfbb055c99019ecf9e977500c66412d01dad1af00e6b69ea6c3f93a2",
    size: 10857,
  }],
  [approval + "@" + guides146, {
    ref: guides146,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "f4b929b41092250076271cf49e4c44f541b2f5c5c919338d340e491a517dae4f",
    size: 6130,
  }],
  [approval + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "4a98142bad4b1f65ed0623fbcad24ac6cf3e8b87d27050d23f7a86f41cb6f1e8",
    size: 6054,
  }],
  [pydantic + "@" + guides146, {
    ref: guides146,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "6a70ede316bdc46b417998e7a7ad9281fa4f4a32a70408a17b52af4a2cbfb934",
    size: 4752,
  }],
  [pydantic + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "adfc3f78de9e7ff5b16394424eaa0f054f3ec989e6f50fe6f2ba5eaf4bed748c",
    size: 4676,
  }],
  [postgres + "@" + guides146, {
    ref: guides146,
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "aa909e4f25e572c56061e6d4ecf5f9a73374233564bdcecdc2ec0f45dd9f06b6",
    size: 32682,
  }],
  [postgres + "@skills-v1.46.0", {
    ref: "refs/tags/skills-v1.46.0",
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "7195f41d2593ab3b309cfcbfa58ee6e71ed83fec60580ffe72cf65497b8014f8",
    size: 32606,
  }],
  [implementation + "@" + guides145, {
    ref: guides145,
    source: "715ef9f0d124c84ef4cadb48a43e88add312d4e87e17a50a9c94726365399c90",
    installed: "fd2eeaca4afa958ac66b0ec460c6937e031bbe0756163536d8f3e61880b6dda5",
    size: 32724,
  }],
  [implementation + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "715ef9f0d124c84ef4cadb48a43e88add312d4e87e17a50a9c94726365399c90",
    installed: "928df76f8b8b36924c68ff711015aedfed2cb9ea2e77e7dd90d3d13e82f2f98b",
    size: 32648,
  }],
  [forecast + "@" + guides145, {
    ref: guides145,
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "76ccee34aa28d8eb6b02c9fa59dd242acb7283c0b280c0cf79dcbbbb961ab57f",
    size: 32752,
  }],
  [forecast + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "00c33f781c94626a8e1531f0c07896cb54f34737124a785a3647f6ed5f6da914",
    size: 32676,
  }],
  [django + "@" + guides145, {
    ref: guides145,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "f5c3f942973b68ff9a127a770bda5370e814c424fc05d4fe27bcab978b9f9375",
    size: 10933,
  }],
  [django + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "bc2db096d51903c0abf70cf944a1032204eb2cd4fd7ef99385f73cbc3c8b8e8d",
    size: 10857,
  }],
  [approval + "@" + guides145, {
    ref: guides145,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "5df0cbd0e1ced3516a7e938332b1ff1abffaabf524a52483e9a915d45f5e3ce8",
    size: 6130,
  }],
  [approval + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "dca99e7bc549a82780a281a5bf81f40a771be356b9891e4020161a9f385f58ec",
    size: 6054,
  }],
  [pydantic + "@" + guides145, {
    ref: guides145,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "1decce4f51e20d0982e57e19f3fffe0d98d316dd2857afc619e680a9f888ee9a",
    size: 4752,
  }],
  [pydantic + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "7dc2357fe0ab0325d3a161e40eee08e1581ae4765e7a6b9e90ee77560804b6f7",
    size: 4676,
  }],
  [postgres + "@" + guides145, {
    ref: guides145,
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "64ca765fc255627f0f710c5d8acddb05ecb55ae17f7a01a68f1dc6815a26e5a2",
    size: 32682,
  }],
  [postgres + "@skills-v1.45.0", {
    ref: "refs/tags/skills-v1.45.0",
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "3d54cf59c992d2be36f48f0d0fd6652b8b995eec514da12d70ebe2a510110980",
    size: 32606,
  }],
  [implementation + "@" + guides144, {
    ref: guides144,
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "732746bca90c739cf9aff4a651fe1ad3e5170bc17942ea0b7c529b7c75f53be2",
    size: 32737,
  }],
  [implementation + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "4704cb341d348d5e0f0bb3b928511eb3164b19e6b472ac83fa71b778a0b7d73c",
    size: 32661,
  }],
  [forecast + "@" + guides144, {
    ref: guides144,
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "0a27b2165927d2cba0df7aa4c5daeecb5d21fdae92d85d03922ba03cd910513f",
    size: 32752,
  }],
  [forecast + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "2dc96fadf9205fa8b60981dc169e7262a43135d38c3a4c3e23af1b4a9bfdb34e",
    size: 32676,
  }],
  [django + "@" + guides144, {
    ref: guides144,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "8aa15b146be61f0b8fe5633a3d57edf091221fb2d67b97fc67c8510da13a22d1",
    size: 10933,
  }],
  [django + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "38c3af2b61907b975295fe956753d7e297b5b0cd5ee30d49a965aeb14161c6eb",
    size: 10857,
  }],
  [approval + "@" + guides144, {
    ref: guides144,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "9603678330526a5d75556b30bfefcc0b02b5b366b7005b51b335424f188e1648",
    size: 6130,
  }],
  [approval + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "b6e9540262c15f22c8e411057a3fc7d714cd2f52ce45e69d6515fc007f7f5a40",
    size: 6054,
  }],
  [pydantic + "@" + guides144, {
    ref: guides144,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "e07ac069bbb43aa01a452f732fbb7946d10fc4f72a4051fd8689b8a982fc6559",
    size: 4752,
  }],
  [pydantic + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "22dd45976e80896a49824c20d9483b9039652af27a6f162f20280599111f5888",
    size: 4676,
  }],
  [postgres + "@" + guides144, {
    ref: guides144,
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "c1967c35a31d56b2bedf5ce2c906a571c67997b7f57122221f7357fedf7c30af",
    size: 32682,
  }],
  [postgres + "@skills-v1.44.0", {
    ref: "refs/tags/skills-v1.44.0",
    source: "4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63",
    installed: "b68952582e9e76963d56802d8dd633f0b98b350498a70665faf423a284739292",
    size: 32606,
  }],
  [implementation + "@" + guides143, {
    ref: guides143,
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "4d468203f66b19c205dd524e540e5599b883b882541bf8a0c3a7df8c64b10c8e",
    size: 32737,
  }],
  [implementation + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "437698abef991e617cb2912ed895e5866b20b9b2fec442f9537d6e0674e2bb52",
    size: 32661,
  }],
  [forecast + "@" + guides143, {
    ref: guides143,
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "aa89bdcfa45e4f9edb2d25356d9e7811b7b452d208dc6cce8ad9b1b59f6baf20",
    size: 32752,
  }],
  [forecast + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "ac5a9146c26eca290548000f614fab8cf57b4963d285852059de6735663c4120",
    size: 32676,
  }],
  [django + "@" + guides143, {
    ref: guides143,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "c76d9589998fc704ed53035f50735fcc2dcba2d43d07649e0bf11932804e2ba2",
    size: 10933,
  }],
  [django + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "5cf4a6604d1e38206a40d972ce31c73f16bfe41d3722fc860fbeb288410a89f3",
    size: 10857,
  }],
  [approval + "@" + guides143, {
    ref: guides143,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "910588cdfab4fb815cab9174fa35c8f4b83bbb41385399c2b856e109dd29e6b6",
    size: 6130,
  }],
  [approval + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "839917ef84f9b25b045c9fa4b29f9d0e459fcea972fb10d9c701fecc79b83bfd",
    size: 6054,
  }],
  [pydantic + "@" + guides143, {
    ref: guides143,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "b3132d93c4f06fc34ebcd6d77476867e9c740868b76c032ac0f0ec5589f88045",
    size: 4752,
  }],
  [pydantic + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "540c5c7b8e57d8fe252c0ad1c2f4ce63c7b24529b20e24abd05d78f845402a05",
    size: 4676,
  }],
  [postgres + "@" + guides143, {
    ref: guides143,
    source: "04aa20e0538d593f8b60a1c45a2bea44b2e46f78e620a55ecb2d5122ed647e48",
    installed: "e13d993092af1cb38d1911a79989a154e372278b7dbe9e1400d9ef5dc60bd11d",
    size: 32296,
  }],
  [postgres + "@skills-v1.43.0", {
    ref: "refs/tags/skills-v1.43.0",
    source: "04aa20e0538d593f8b60a1c45a2bea44b2e46f78e620a55ecb2d5122ed647e48",
    installed: "4debcf4ce816e004e7aa407b7e691bf1018a342f5bd21691e1670f893c366746",
    size: 32220,
  }],
  [implementation + "@" + guides142, {
    ref: guides142,
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "6f3508bb4c5a38ab59d7680f7d12e3082fe41a94a8f062f65b1e396c1fa9d5c1",
    size: 32737,
  }],
  [implementation + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e",
    installed: "4f40caef52b0b9dd00890cecf40ca6d7497180cd9b8377f767ed6f6e3c89f692",
    size: 32661,
  }],
  [forecast + "@" + guides142, {
    ref: guides142,
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "e5b0d6eec3a0b202bd1f8efc7606e9b30a2cef6e55de42aea3bc91887787fd13",
    size: 32752,
  }],
  [forecast + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991",
    installed: "0ed4d22f62122cdcfc436122e848c022d19ab427fb50437716754c8f4241e863",
    size: 32676,
  }],
  [django + "@" + guides142, {
    ref: guides142,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "26b743f579b8ef0f11eed94976ea528eb2bc66c03c2130d559945d843224abca",
    size: 10933,
  }],
  [django + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "af48571adf9e16eaa3340c84d10b4e4ab9aec146f5bddb3675ee814ff827059a",
    size: 10857,
  }],
  [approval + "@" + guides142, {
    ref: guides142,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "5961a0abc1ea3633dc1faa64416a58936e80ee1f75c008780115c271349fd8d4",
    size: 6130,
  }],
  [approval + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "a2580a66a1b533e4cf974d907dda4f6b227b8716b2d450607676fda88a620666",
    size: 6054,
  }],
  [pydantic + "@" + guides142, {
    ref: guides142,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "102f7572a3bb2f18e5734ddccf54af9b668d7c90f47df04d47229d1df0eea5f8",
    size: 4752,
  }],
  [pydantic + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "1d56b880ee839ac4bdf3ca75f35b779bf029d5ec920bc9797de6902e46b02773",
    size: 4676,
  }],
  [postgres + "@" + guides142, {
    ref: guides142,
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "529a152a20e5042761a1ac3306ede60ba13cdfbbab278ea47dec59ad6df5dde9",
    size: 29878,
  }],
  [postgres + "@skills-v1.42.0", {
    ref: "refs/tags/skills-v1.42.0",
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "7793480aa1b26a8ebfc2d398a62cbd23188e1c308cbded9385efbc4aafd8b113",
    size: 29802,
  }],
  [implementation + "@" + guides141, {
    ref: guides141,
    source: "6082752b597a82676c2bc40c920eb3005b657ce249e1471ffa9d627aaa0a5980",
    installed: "09609a8acd90de7f592ccebba6d4541e5503e1b978e97588bb95d77d958864e5",
    size: 32663,
  }],
  [implementation + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "6082752b597a82676c2bc40c920eb3005b657ce249e1471ffa9d627aaa0a5980",
    installed: "557ee544f5e288157b84940c4303a2e5b77cc6b185b8843c969793feb4f7193c",
    size: 32587,
  }],
  [forecast + "@" + guides141, {
    ref: guides141,
    source: "3bff821b4ce83503786e0b247b47a17bf513e2ffb605846b6e4164a0ed13cf91",
    installed: "069d7067bcad2d3d3923fab06b25c435bf76824055afc77f3cb059c67c9a4adc",
    size: 33006,
  }],
  [forecast + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "3bff821b4ce83503786e0b247b47a17bf513e2ffb605846b6e4164a0ed13cf91",
    installed: "177ddf17361bbd7b937be0b4f1dfdbcd31d5af40a7db915eb5dd749e4e05c67b",
    size: 32930,
  }],
  [django + "@" + guides141, {
    ref: guides141,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "79d6f63b97bdab222c60c4f45b688d8785bc876c559727481d0104fc572b8910",
    size: 10933,
  }],
  [django + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "8a44ced46842ab03d5b97ee8d48a1d303f4e3ab5f07b17008f358398428b76a2",
    size: 10857,
  }],
  [approval + "@" + guides141, {
    ref: guides141,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "65749e7208acc0a44d2f8ecd261c22c07e3e0eefbb137d2329524444fedf54af",
    size: 6130,
  }],
  [approval + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "bab239e5dee5173d938a93e4e3f0cda2e78e28f57a49d2e5ce7328cdc16d4960",
    size: 6054,
  }],
  [pydantic + "@" + guides141, {
    ref: guides141,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "06cc9a570122d805f7c523ebcf804f3059fdef8db10773c35eb4005c301f2091",
    size: 4752,
  }],
  [pydantic + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "4c7c43c379e6609538ac518d98cb098f776415f7d7138da2b9530ecb1577962d",
    size: 4676,
  }],
  [postgres + "@" + guides141, {
    ref: guides141,
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "ad25770465caee1fc9791d2ef5e2d52dc2fbab5f5be8a0f99563c605ac342405",
    size: 29878,
  }],
  [postgres + "@skills-v1.41.0", {
    ref: "refs/tags/skills-v1.41.0",
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "fec2df1c7d50af7a92340b6c381c53cf37b3c0869cece4bc36413690fc3c0d21",
    size: 29802,
  }],
  [implementation + "@" + guides140, {
    ref: guides140,
    source: "2340845f6e984cdf42353caae2abad13b21d5fe37322ff43e5ed6754273d6504",
    installed: "6d681e18b7c605f3107055b37138de5e44ccf03392591b73004dd7fdf0416cb9",
    size: 32585,
  }],
  [implementation + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "2340845f6e984cdf42353caae2abad13b21d5fe37322ff43e5ed6754273d6504",
    installed: "71e698e718dfc2887196dbbe806036bdc459acb25bedad4599871961c9d394f7",
    size: 32509,
  }],
  [forecast + "@" + guides140, {
    ref: guides140,
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "ab809ab8d6a0a11744f719cdae7752c19a03fb49cc229e87692732808c76f1cc",
    size: 32933,
  }],
  [forecast + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "d592abe04480b0357220257815ec86bba67bc476a129a90a06212afde6701547",
    size: 32857,
  }],
  [django + "@" + guides140, {
    ref: guides140,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "41ffec35872e8ba179826a644c750321489c2a74478aa7b668825e5eefaf28ac",
    size: 10933,
  }],
  [django + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "cd24d2b56ff3e31e3bc7117fd2ae7594906db0b42ff12fff46591bec5fe53d75",
    size: 10857,
  }],
  [approval + "@" + guides140, {
    ref: guides140,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "ece14eb853359a2601b425de76daed0b689a2b772e9ddd51ccdad8e5f0e7bc2b",
    size: 6130,
  }],
  [approval + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "16a11dc55cbbb73cfa5b7bb421b3dc9596583af28d28a48e2318655c56651753",
    size: 6054,
  }],
  [pydantic + "@" + guides140, {
    ref: guides140,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "26d2050546e0a7fdab879fd2bd7cb28fd9208bdb3e7579f81faf909bb329253d",
    size: 4752,
  }],
  [pydantic + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "030a93b560b7916393b4e6ea8c5bf3074b4e88ecc3d3f3be3f73f7fa86f64a70",
    size: 4676,
  }],
  [postgres + "@" + guides140, {
    ref: guides140,
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "0f19f8c576a66a95648036ec0c197f427fcf614bfc961c3ebd365ab0c5bce74f",
    size: 29878,
  }],
  [postgres + "@skills-v1.40.0", {
    ref: "refs/tags/skills-v1.40.0",
    source: "d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32",
    installed: "81ab9d071a15ffa1c62d94599a9ff63c470287f17a4200ce7fe3de5410b5f738",
    size: 29802,
  }],
  [implementation + "@" + guides139, {
    ref: guides139,
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "1d36e23495b781bb59ba67784d6d8c9ba7d9056dde954f1977a2b5e60d4781ff",
    size: 32854,
  }],
  [implementation + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "633cb9c63b72a6ce6e3acb688b15d135718f057831bdd969e7e8e376600d33ad",
    size: 32778,
  }],
  [forecast + "@" + guides139, {
    ref: guides139,
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "99f129311eaa9aa574cc5f343c3d16b39af02703d2798aea95cc17ea49a77c2e",
    size: 32933,
  }],
  [forecast + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "9d27b5eb8b1e1682a57ebae26631eb1c2eb4d46b606f35a4bcda8e23bcce85b0",
    size: 32857,
  }],
  [django + "@" + guides139, {
    ref: guides139,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "42977a7ad9b548fbd680ed16dda7165d0ddbdfa84b5b0d9b486fca4666b69a48",
    size: 10933,
  }],
  [django + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "acb8fe79839ae10bd4d96d5fd80676f5c65bf4f4d3765553af05eed17fc1a069",
    size: 10857,
  }],
  [approval + "@" + guides139, {
    ref: guides139,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "45b20c5166e7fe473553af167ce4466130530d37eba9d03330c58e1e398cd26a",
    size: 6130,
  }],
  [approval + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "f384af28e94cc7df7b7c4e20995bfea04399053bcafd7ef2a4b15a12c82bd8db",
    size: 6054,
  }],
  [pydantic + "@" + guides139, {
    ref: guides139,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "f825e043e3b477346e6bf14893e6f7d8a5f983279c8b89597504002e56944e89",
    size: 4752,
  }],
  [pydantic + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "62641ab84988d9e1fa572e1c7ab92f1a2c0b4d5e68b44983515c3f9a1f2e12c0",
    size: 4676,
  }],
  [postgres + "@" + guides139, {
    ref: guides139,
    source: "b50612419dcf93fe87b43285656104fdf853aba5123c110a68d205f35b56515c",
    installed: "15c3d3920e630b774e2c514dee5aa5ce749d3dc5a46891e043afd7f792f5b7af",
    size: 27677,
  }],
  [postgres + "@skills-v1.39.0", {
    ref: "refs/tags/skills-v1.39.0",
    source: "b50612419dcf93fe87b43285656104fdf853aba5123c110a68d205f35b56515c",
    installed: "7835acd2368a6090a7235397c8089a47e1c60a3ec48fe7c2266ca0dba3a58ed0",
    size: 27601,
  }],
  [implementation + "@" + guides138, {
    ref: guides138,
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "3a25551509e9a6299776722479cde066561d6977efc4340162fcc44f3925efd8",
    size: 32854,
  }],
  [implementation + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "21d62c7217bf8aaac89b7c25555a7f7f58005c4c104fb89714b2315ee437a655",
    size: 32778,
  }],
  [forecast + "@" + guides138, {
    ref: guides138,
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "6cc1a41a2048f223067a709f09702f2bb4c262e2c31d0cdf8ee63bdc055d48b2",
    size: 32933,
  }],
  [forecast + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949",
    installed: "d48193862b0525622fd52844cd3ddb526012ad8836169a577cb3ee3a6b24e4e0",
    size: 32857,
  }],
  [django + "@" + guides138, {
    ref: guides138,
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "db6dc42dc5d47eab3a859e8f0b70f4cd810bf642f082eec9f86b654b8f6d097d",
    size: 10933,
  }],
  [django + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba",
    installed: "305babb3df9d2485ae6d40f4c1cfc28a08b1beed4c75dc61a45eeddd0f1eeca9",
    size: 10857,
  }],
  [approval + "@" + guides138, {
    ref: guides138,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "f9812d9f128a3588e0dd9881ed799054a9833c9199557d15cb250f40f550983e",
    size: 6130,
  }],
  [approval + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "7ee8148759f6d4666003d2b372921d12c0f582ca6fd0c5b4c2ae36a424862684",
    size: 6054,
  }],
  [pydantic + "@" + guides138, {
    ref: guides138,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "918fd0dee88393baddbefea5aae039c4a4f63fe01afc24e9cf91952598d233d5",
    size: 4752,
  }],
  [pydantic + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "150a4c93bd614972275f06b71cb5e71e21a2afda1340ca7ae45edd74c12bdc9f",
    size: 4676,
  }],
  [postgres + "@" + guides138, {
    ref: guides138,
    source: "0a22c9fead72017337f002a80c3e6ff567b800fc18abec74548c4682b84e8867",
    installed: "c4ccf4f506e48e8c7f517c38ec644f0c878899ba94e8587dfe5ce38209223732",
    size: 22495,
  }],
  [postgres + "@skills-v1.38.0", {
    ref: "refs/tags/skills-v1.38.0",
    source: "0a22c9fead72017337f002a80c3e6ff567b800fc18abec74548c4682b84e8867",
    installed: "6af980189917ddf54a17a68f79055257c4d54995b6c3bcbf454ea303a08e2c47",
    size: 22419,
  }],
  [implementation + "@" + guides137, {
    ref: guides137,
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "4e14878c649c96939f4de79139f2f2ae5c7ea94d084dcc1ab0336d747575220e",
    size: 32854,
  }],
  [implementation + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "ca5d7c4e11e386f5e869c37c69141a79ad4a7a28bf463b951945c4585528a78b",
    size: 32778,
  }],
  [forecast + "@" + guides137, {
    ref: guides137,
    source: "b7d346aa742f5e53093a7d8751ed4745614993751dccdba1656d530fcd9d0510",
    installed: "8834b20c1b936f6aa6ca3afdf89a3c92d9c1e81b95a79be1d7255fba314b1b1f",
    size: 32945,
  }],
  [forecast + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "b7d346aa742f5e53093a7d8751ed4745614993751dccdba1656d530fcd9d0510",
    installed: "463f5c79cb4d6884987928aa25152137819d8f8fada07f409abbc421028350af",
    size: 32869,
  }],
  [django + "@" + guides137, {
    ref: guides137,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "6f7a5db13d3649dea6681be25676792b7c370dbd9ea48532ffba223a17737fe8",
    size: 7993,
  }],
  [django + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "7571a5140537916632de5c8ea1969040300ad60ca6efb233debc40b6d7e2194b",
    size: 7917,
  }],
  [approval + "@" + guides137, {
    ref: guides137,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "8dacd1febfc2a5e851d407c3dc79bcee3731cf33bc889f48d0c42daed24dd8ab",
    size: 6130,
  }],
  [approval + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "1929f1d1f3500adbec620d0da85b151749f3d4db890124cb8ef58b1bcd4a9eb1",
    size: 6054,
  }],
  [pydantic + "@" + guides137, {
    ref: guides137,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "9216180a4f9ab02e016c44bb3b511b49a89c8e5b67bd1cbad55b41e73879e512",
    size: 4752,
  }],
  [pydantic + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "f7c6d366f2295070810d4827180474392ee94dc10696b46a4d3442b4ec0e7545",
    size: 4676,
  }],
  [postgres + "@" + guides137, {
    ref: guides137,
    source: "e749905863819198be6d7c1ae2322ec6ea1c9b15916c91187e32293c8af41a18",
    installed: "614497ecc673418b42a9174b6859c6a22349433709be2b68ba4168d99e66549e",
    size: 14402,
  }],
  [postgres + "@skills-v1.37.0", {
    ref: "refs/tags/skills-v1.37.0",
    source: "e749905863819198be6d7c1ae2322ec6ea1c9b15916c91187e32293c8af41a18",
    installed: "61a87815cc903e44c39b8857516c50b995b8fe9f57de22214cdbc10100b334d6",
    size: 14326,
  }],
  [implementation + "@" + guides136, {
    ref: guides136,
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "261def2b24ad46705f6b6075b82d0a2e7b0318437259612fc229682b38ceac10",
    size: 32854,
  }],
  [implementation + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c",
    installed: "1907df2e94dd17d4ca75f19794ea9011f59acfe1b4f127c6c1558d2f31da7bc4",
    size: 32778,
  }],
  [forecast + "@" + guides136, {
    ref: guides136,
    source: "b7d346aa742f5e53093a7d8751ed4745614993751dccdba1656d530fcd9d0510",
    installed: "576809170828111a8e7e243d3051abb45cd84694b62600824b4a2600f3929aac",
    size: 32945,
  }],
  [forecast + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "b7d346aa742f5e53093a7d8751ed4745614993751dccdba1656d530fcd9d0510",
    installed: "1a5b9bafcbba6203d95fd24d8d99509b296e7555bec4398944f6ddfd4df495fb",
    size: 32869,
  }],
  [django + "@" + guides136, {
    ref: guides136,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "aac8d9bd8e6e97bdc3120fde590929bb06cca55681743f3ce91e2099b4e890da",
    size: 7993,
  }],
  [django + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "b45a4518575e85800f47eaac843c91da70dd5c4d38747cb3b36a90fa77ae6dcf",
    size: 7917,
  }],
  [approval + "@" + guides136, {
    ref: guides136,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "8a0f81a1e6a779363e6afd9c04b529535dfa22735c57e6caeabb91655a670a0b",
    size: 6130,
  }],
  [approval + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "30e22b9ff8a5ac0c517902e7dfd53c627b24bc91c4a29c5ca0cc6d0217f4e78d",
    size: 6054,
  }],
  [pydantic + "@" + guides136, {
    ref: guides136,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "4006e56835b72b54b520c4661d91e65f6ef1e0db0a99a596c34cf708d11af58a",
    size: 4752,
  }],
  [pydantic + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "599fd2240ff2f40cff308ff1fd30ad4541dd4125d2465f0c3295a1701e548316",
    size: 4676,
  }],
  [postgres + "@" + guides136, {
    ref: guides136,
    source: "143614517ae80ecd068bc3369f9e165b2db269e01ce934c2599298604df25667",
    fixture: "1.36.0",
    installed: "afb9b7f887d73afb9e21c39909dbdddeb867edaa1029c4571af9f94dc80706ed",
    size: 8769,
  }],
  [postgres + "@skills-v1.36.0", {
    ref: "refs/tags/skills-v1.36.0",
    source: "143614517ae80ecd068bc3369f9e165b2db269e01ce934c2599298604df25667",
    fixture: "1.36.0",
    installed: "eb20ca697cd98b29d760cfa5fafd3eac97c4af61f41246a1fcd25bf8646d7ab1",
    size: 8693,
  }],
  [implementation + "@" + guides135, {
    ref: guides135,
    source: "bd4f510b4ea6c8800476087c578eefc97d8ede6c40f10ac0a42fcae3611b64d4",
    fixture: "1.35.0",
    installed: "37136951b0b1f65692bb1b63365291df6ab9d596774475eb2df7584f8e2abf84",
    size: 32273,
  }],
  [implementation + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "bd4f510b4ea6c8800476087c578eefc97d8ede6c40f10ac0a42fcae3611b64d4",
    fixture: "1.35.0",
    installed: "759f8e57a58ffe551012ee38366400106700a6d3da2daf8d094b744d70956511",
    size: 32197,
  }],
  [forecast + "@" + guides135, {
    ref: guides135,
    source: "5f3f04509950e8c8c534e340cab19c5f2d60650850f590da0c7ec24f71fcd014",
    fixture: "1.35.0",
    installed: "f569f42bcbafa05681aea82d1861239730402fa2686870061e04fa4cdf56e2a2",
    size: 32393,
  }],
  [forecast + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "5f3f04509950e8c8c534e340cab19c5f2d60650850f590da0c7ec24f71fcd014",
    fixture: "1.35.0",
    installed: "26512b137f0234bee9a1edcd8436dd089762d0187f7620d7d394fe4f02b83955",
    size: 32317,
  }],
  [django + "@" + guides135, {
    ref: guides135,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "75af18064209b162bb11a5fe2892f59b5860c94bda98f7e333e4628b56ecd656",
    size: 7993,
  }],
  [django + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "86ea4f0358b91b1874d02a0757a1f66282c2b656aa7752ee5f2b11ada3c7ecb4",
    size: 7917,
  }],
  [approval + "@" + guides135, {
    ref: guides135,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "feb0b0cc0012698d25d7b6b7544df4ce3b825ee4fa9b82a9566faf892f4b173a",
    size: 6130,
  }],
  [approval + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "0a772514686a785505673ef22645b5aa90dee6a04e419b6e2f570bd391bf3409",
    size: 6054,
  }],
  [pydantic + "@" + guides135, {
    ref: guides135,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "53012faf4aef95bbc080f07bd997b63af2936c3b03447f6af4d8d87ed3bdc9ef",
    size: 4752,
  }],
  [pydantic + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "942f80ed6cecfe47400a62aff6fd71fb0783da4f01f86d9f4330ca262fae9abe",
    size: 4676,
  }],
  [postgres + "@" + guides135, {
    ref: guides135,
    source: "143614517ae80ecd068bc3369f9e165b2db269e01ce934c2599298604df25667",
    fixture: "1.36.0",
    installed: "1f19ad63e414742719bf344f40920974bf969bf008978266588655ed42cd260a",
    size: 8769,
  }],
  [postgres + "@skills-v1.35.0", {
    ref: "refs/tags/skills-v1.35.0",
    source: "143614517ae80ecd068bc3369f9e165b2db269e01ce934c2599298604df25667",
    fixture: "1.36.0",
    installed: "79b14491acb28bcb957be765bdf94af249694d4eeb476e158898897b12720167",
    size: 8693,
  }],
  [django + "@" + guides134, {
    ref: guides134,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "9987e86bc2c673ccc42295dcd39c0c08a32675ecc8b7340e8e2d9ecf7436f8cc",
    size: 7993,
  }],
  [django + "@skills-v1.34.0", {
    ref: "refs/tags/skills-v1.34.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "2199738582b54d2dc5086cd7dbf756b0c681393eb4f9b9e7e4da839aaae4b39d",
    size: 7917,
  }],
  [forecast + "@" + guides134, {
    ref: guides134,
    source: "5f3f04509950e8c8c534e340cab19c5f2d60650850f590da0c7ec24f71fcd014",
    fixture: "1.35.0",
    installed: "ec830b7d3c522692402d43a4d80509d91b445dd613f3afb28964048661c76591",
    size: 32393,
  }],
  [forecast + "@skills-v1.34.0", {
    ref: "refs/tags/skills-v1.34.0",
    source: "5f3f04509950e8c8c534e340cab19c5f2d60650850f590da0c7ec24f71fcd014",
    fixture: "1.35.0",
    installed: "dbac4dd642ca9b6da60964342cdd2a431eec88b9deb459090c17402410edf2d7",
    size: 32317,
  }],
  [implementation + "@" + guides134, {
    ref: guides134,
    source: "bd4f510b4ea6c8800476087c578eefc97d8ede6c40f10ac0a42fcae3611b64d4",
    fixture: "1.35.0",
    installed: "92c9392abec80f055c3cfaa98dfa41f09c22d0fb628a197c964bc64c8078631a",
    size: 32273,
  }],
  [implementation + "@skills-v1.34.0", {
    ref: "refs/tags/skills-v1.34.0",
    source: "bd4f510b4ea6c8800476087c578eefc97d8ede6c40f10ac0a42fcae3611b64d4",
    fixture: "1.35.0",
    installed: "93d0cc95a76efb8b35b1328a109af7ead86bcdbd98bcbff4257c7aca4c56bf11",
    size: 32197,
  }],
  [pydantic + "@" + guides134, {
    ref: guides134,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "c3cc2bdfcaf38e1210d7496da666856e773f208e0d7edc22d9485a745a286245",
    size: 4752,
  }],
  [pydantic + "@skills-v1.34.0", {
    ref: "refs/tags/skills-v1.34.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "65b50f2f41b8c7d8f3edb533a001d7ec6167b2e762ac1d056861f3a7b9b51966",
    size: 4676,
  }],
  [approval + "@" + guides134, {
    ref: guides134,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "3b913a21b5d252d4fde855423b54631c3cfa7d37a94587e84186004014bbf72b",
    size: 6130,
  }],
  [approval + "@skills-v1.34.0", {
    ref: "refs/tags/skills-v1.34.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "33c51bb19ff0f2840be0461ec556164eac0bba6d8ec00bdd4ce8506a4ff467c4",
    size: 6054,
  }],
  [django + "@" + guides133, {
    ref: guides133,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "7dd103f878b1f24587409edda495188d2339c2cd959c80ec39279ed8297b6405",
    size: 7993,
  }],
  [django + "@skills-v1.33.0", {
    ref: "refs/tags/skills-v1.33.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "db10a7e540e9cffc15cc07be19878a7d99ea9eb519d6f24526c33c4cf7ad8212",
    size: 7917,
  }],
  [forecast + "@" + guides133, {
    ref: guides133,
    fixture: "1.33.0",
    source: "fe19c821888af69e821c739888535ac256b1ecf835672e6e3c7bbcc2d4ac1102",
    installed: "0adc2730e65e14c6731062ba642fa6107437dba2111bf5a3c58584629509f254",
    size: 32469,
  }],
  [forecast + "@skills-v1.33.0", {
    ref: "refs/tags/skills-v1.33.0",
    fixture: "1.33.0",
    source: "fe19c821888af69e821c739888535ac256b1ecf835672e6e3c7bbcc2d4ac1102",
    installed: "0a5d84b865ed38f70bcea83c150a068d23c8fea1c6dc77dbabe471a19f744486",
    size: 32393,
  }],
  [implementation + "@" + guides133, {
    ref: guides133,
    fixture: "1.33.0",
    source: "c51c0756003be6b8fc2850ef26ed5365871b64f077c29cd3fd88bc994ca05c25",
    installed: "0738591d131b17f64ba393716430da74003d8ac90daa184414ef191ebfe4b658",
    size: 32077,
  }],
  [implementation + "@skills-v1.33.0", {
    ref: "refs/tags/skills-v1.33.0",
    fixture: "1.33.0",
    source: "c51c0756003be6b8fc2850ef26ed5365871b64f077c29cd3fd88bc994ca05c25",
    installed: "b95e0ee295ad3ac427b7ae4251618dfef2ef2e66d811bc59eafc48eeef1fff2a",
    size: 32001,
  }],
  [pydantic + "@" + guides133, {
    ref: guides133,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "f62db6c3f674e85b60a442683d68279ae01bcbb2f01bbb048c065dd926f95724",
    size: 4752,
  }],
  [pydantic + "@skills-v1.33.0", {
    ref: "refs/tags/skills-v1.33.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "3e77a812d6279832c6ba7b1909c15d3469d62a1f63c35865861138cc1a64abf2",
    size: 4676,
  }],
  [approval + "@" + guides133, {
    ref: guides133,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "16f9158d33fa3841d6dd4b1d9f594c1507673a77102c4404c8dd608326efeadf",
    size: 6130,
  }],
  [approval + "@skills-v1.33.0", {
    ref: "refs/tags/skills-v1.33.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "ecff65092559b86df7bd0d20d238b5005d82cbaf3c02c3f48066dbfe698c1788",
    size: 6054,
  }],
  [django + "@" + guides132, {
    ref: guides132,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "1fb73d830d499f787fcf56f9dd9a49208f83d4a7b19b9ebcba406334ee3f387f",
    size: 7993,
  }],
  [django + "@skills-v1.32.0", {
    ref: "refs/tags/skills-v1.32.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "061e647f91ec5ae83d5eb568c7b1ab534a95fbcb9250b6c908ec809a57d2ef40",
    size: 7917,
  }],
  [forecast + "@" + guides132, {
    ref: guides132,
    fixture: "1.32.0",
    source: "6dff8bee7577d57f98cdd2c554ee984489edd65468a6f3d4fa2321edf92617ab",
    installed: "918fdfd249fb67f97ed872dbfafa221518ea6694d9f74ea7e967789ce823139b",
    size: 29918,
  }],
  [forecast + "@skills-v1.32.0", {
    ref: "refs/tags/skills-v1.32.0",
    fixture: "1.32.0",
    source: "6dff8bee7577d57f98cdd2c554ee984489edd65468a6f3d4fa2321edf92617ab",
    installed: "00dfcc8882f9922f6003ef65b8fc91042a4996eef0d3fb04d174f1f4c7556931",
    size: 29842,
  }],
  [implementation + "@" + guides132, {
    ref: guides132,
    fixture: "1.32.0",
    source: "7012734905b34285c26f4dfb6283f8d45b6947856b09b8ca5f3a1acf47389685",
    installed: "e7525b170d87496bd65d5c760eae147b45ccc01cea1a297f61b68e624d9ff8e5",
    size: 32935,
  }],
  [implementation + "@skills-v1.32.0", {
    ref: "refs/tags/skills-v1.32.0",
    fixture: "1.32.0",
    source: "7012734905b34285c26f4dfb6283f8d45b6947856b09b8ca5f3a1acf47389685",
    installed: "b9d83ab93492479aa333448ea7757eb2b19415c20350a99d25d46cc08cc03107",
    size: 32859,
  }],
  [pydantic + "@" + guides132, {
    ref: guides132,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "cb23ce6c483bd001b0d4453660a6d6f00ebcdba264228dfe11ff8a6be5fc9a01",
    size: 4752,
  }],
  [pydantic + "@skills-v1.32.0", {
    ref: "refs/tags/skills-v1.32.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "8e0c7bf0e7c45b64e8e76ca2f347166e4cacf464d95dde9586c0c870682f13d3",
    size: 4676,
  }],
  [approval + "@" + guides132, {
    ref: guides132,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "20cf7d9e5f806e08dcafc0d199601f999c4c72b53c5f5e5923618a4814cda1d2",
    size: 6130,
  }],
  [approval + "@skills-v1.32.0", {
    ref: "refs/tags/skills-v1.32.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "7b19eed803e7a57fbe24a32851d0af5cc4a6a02446635cb0dcaaa7cc6e78a0c3",
    size: 6054,
  }],
  [django + "@" + guides131, {
    ref: guides131,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "6f824e1686f69852ff49e32b102b1ab21c0c1e2c9d2dfcdd4dcfe061014d354f",
    size: 7993,
  }],
  [django + "@skills-v1.31.0", {
    ref: "refs/tags/skills-v1.31.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "552fa27004b42f8479f059190a4e78c762cae009342f3274c5a845f57949bf7e",
    size: 7917,
  }],
  [forecast + "@" + guides131, {
    ref: guides131,
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "c3bb57c7e4a2f0fa5f52f24596afb33e90dcda1fed82bcc136b1a3af4de7ee12",
    size: 27623,
  }],
  [forecast + "@skills-v1.31.0", {
    ref: "refs/tags/skills-v1.31.0",
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "16e51938258ce9c86f92f6bf6e06b29215989ad1f20df92c9febc2f08a1e434f",
    size: 27547,
  }],
  [implementation + "@" + guides131, {
    ref: guides131,
    fixture: "1.31.0",
    source: "9941b6ac0f9c214ab9ec14f7809ad47693d36cd352ecc4a60a5d56af5e34b304",
    installed: "bfd6b24c03711ac8f6dae1d12342fa00611dcf7268e3d1d562301c4cad4788c9",
    size: 32704,
  }],
  [implementation + "@skills-v1.31.0", {
    ref: "refs/tags/skills-v1.31.0",
    fixture: "1.31.0",
    source: "9941b6ac0f9c214ab9ec14f7809ad47693d36cd352ecc4a60a5d56af5e34b304",
    installed: "ef44641aaa9d6ddbc9d4ad1751452321c5f996a06956725b2da2fcc3ea3212eb",
    size: 32628,
  }],
  [pydantic + "@" + guides131, {
    ref: guides131,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "e7893f59b00a64733b9ca582a4ed51854e6b16588557af0dcebade942fd0cc70",
    size: 4752,
  }],
  [pydantic + "@skills-v1.31.0", {
    ref: "refs/tags/skills-v1.31.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "46cdf9b878622084fe009a623e2ca57bcf21fdaee55f82a6226b6652d4cd7a36",
    size: 4676,
  }],
  [approval + "@" + guides131, {
    ref: guides131,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "f41ddc869798df323c3ede0ef370bd5ae643822cad046f0c03d8239f8b0966d2",
    size: 6130,
  }],
  [approval + "@skills-v1.31.0", {
    ref: "refs/tags/skills-v1.31.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "c108ca7a2542a1f09ef36579d9250695c6a08092919a5d68fdb7960c7aff1d0d",
    size: 6054,
  }],
  [django + "@" + guides130, {
    ref: guides130,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "c207325233ed006f9d2e43dfe5c94e9ec3a0284b4f975ffe18ced306b5c1b274",
    size: 7993,
  }],
  [django + "@skills-v1.30.0", {
    ref: "refs/tags/skills-v1.30.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "dac09388b223c2c1de849dafb3573aaa46fd6b7b636e76cac57de754ab609e25",
    size: 7917,
  }],
  [forecast + "@" + guides130, {
    ref: guides130,
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "0ed16db5e70a36d615057d4dd35dd27ffb23d5bf8989e0867be90283f8974e04",
    size: 27623,
  }],
  [forecast + "@skills-v1.30.0", {
    ref: "refs/tags/skills-v1.30.0",
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "c999fc05504adc2892a369b2745aa255963c49c71955cbb2583214970b524399",
    size: 27547,
  }],
  [implementation + "@" + guides130, {
    ref: guides130,
    fixture: "1.30.0",
    source: "22adc33ab08f64fd8ce987ed26544b6a6ef3600748e6836307ba88b4ee2424d3",
    installed: "a2ff5ebbccb980209b229eecd04d90c51c13bb3a8c157b5527e72ef4709d14ce",
    size: 32641,
  }],
  [implementation + "@skills-v1.30.0", {
    ref: "refs/tags/skills-v1.30.0",
    fixture: "1.30.0",
    source: "22adc33ab08f64fd8ce987ed26544b6a6ef3600748e6836307ba88b4ee2424d3",
    installed: "f62e5bab2f170cedab6a94a03763040fc4456ba6046fc169e5a4288a77eeae6c",
    size: 32565,
  }],
  [pydantic + "@" + guides130, {
    ref: guides130,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "363b71c3c259023c118bf8e9892849bd261c8d4dd8705f5868c83484a299d16b",
    size: 4752,
  }],
  [pydantic + "@skills-v1.30.0", {
    ref: "refs/tags/skills-v1.30.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "62d060ea5283219b9e90c3eec0d25516df92a87f6b6c1320bb1836a84f0795e2",
    size: 4676,
  }],
  [approval + "@" + guides130, {
    ref: guides130,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "cc914f0024928b0b911731346127aab50e42bee4d0df4a700eb603c9d3f6c749",
    size: 6130,
  }],
  [approval + "@skills-v1.30.0", {
    ref: "refs/tags/skills-v1.30.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "3c21bb6cd3b33fa68504c20c15ebd44fc0a9fc7972d784e89228fa5ba29324ad",
    size: 6054,
  }],
  [django + "@" + guides129, {
    ref: guides129,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "c2a2c30c583487a9cea60d1eb6380cda99152cd93ca7f7525937090c468764d6",
    size: 7993,
  }],
  [django + "@skills-v1.29.0", {
    ref: "refs/tags/skills-v1.29.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "8dd4a93f7eaba8c27ebca291487ae21fdc56da7f1ebc3b3a0f56812899d251a3",
    size: 7917,
  }],
  [forecast + "@" + guides129, {
    ref: guides129,
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "4939f9d0c0ecc3be67d86ffaae390738d646a6fc1a2a26cc8d97c0fbf03da4b6",
    size: 27623,
  }],
  [forecast + "@skills-v1.29.0", {
    ref: "refs/tags/skills-v1.29.0",
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "05039e78255a24b65969e2f5c61c9b59d63ab877e7a1d651b31e577eb44b2e06",
    size: 27547,
  }],
  [implementation + "@" + guides129, {
    ref: guides129,
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "5d2ef0bd6adefe092097ae75b59d685d02495cc12a59e391f604f2aa2a5ff688",
    size: 32278,
  }],
  [implementation + "@skills-v1.29.0", {
    ref: "refs/tags/skills-v1.29.0",
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "29013807013f6de582aaeb07b494ccaedbc43183cea282077f7f481a53f07e7e",
    size: 32202,
  }],
  [pydantic + "@" + guides129, {
    ref: guides129,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "8ef7cffae6daca70ebbe8d09164779da5fdcc7944262c192d7a3eab73acea806",
    size: 4752,
  }],
  [pydantic + "@skills-v1.29.0", {
    ref: "refs/tags/skills-v1.29.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "9832f2ca417b0c9bdd28cd0387834ff9511c602b7a82a90e5f973e288ad3b726",
    size: 4676,
  }],
  [approval + "@" + guides129, {
    ref: guides129,
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "adf34c21ee2a4bab7c824d1dc84da3811298cf5e18fb0c64480d5bafb70da187",
    size: 6130,
  }],
  [approval + "@skills-v1.29.0", {
    ref: "refs/tags/skills-v1.29.0",
    source: "3060592fc7c480e3fe532fcca5888ad8cb5ccaf44b963228cf0863cfeded6b0b",
    installed: "1a86d4c9a3f0221f89999db8e5bb33efc2551d105c6237caebe21b0b1e780ec4",
    size: 6054,
  }],
  [django + "@" + guides128, {
    ref: guides128,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "d4ec4f375f96c002eb01f698eb30eb3883bc93aa3be2aff680fd8e9316070ec4",
    size: 7993,
  }],
  [django + "@skills-v1.28.0", {
    ref: "refs/tags/skills-v1.28.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "01ee2d7320130d7a5e47f112c01f953b7f69bb70007df567679c477e180d1a1e",
    size: 7917,
  }],
  [forecast + "@" + guides128, {
    ref: guides128,
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "5b7b24cb273b39b3d2f5ff5ac908862a4310f892c1d8b868e0324f56d7f3f16f",
    size: 27623,
  }],
  [forecast + "@skills-v1.28.0", {
    ref: "refs/tags/skills-v1.28.0",
    fixture: "1.31.0",
    source: "d128e0483df1941ff2517ec60951e20d48eeaba7f877150efee1c78eccf17eb1",
    installed: "e1de0b20041ecf855e1ae8b8eab343f4d195a5626baf79d5f7df7bc6f86c5efd",
    size: 27547,
  }],
  [implementation + "@" + guides128, {
    ref: guides128,
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "01139b87c58907a9e61ed8d0fd130b23d8f405a249ca4526e4591ac739b34f4b",
    size: 32278,
  }],
  [implementation + "@skills-v1.28.0", {
    ref: "refs/tags/skills-v1.28.0",
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "6cd61652d4e0e8b0324dc1821acf73d099346bcbc0c9e7fb9ec35465921a3d94",
    size: 32202,
  }],
  [pydantic + "@" + guides128, {
    ref: guides128,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "d3eba8e915a485b4fc1de3a9db628275462c66c92ccb822e69f60376cac16a6b",
    size: 4752,
  }],
  [pydantic + "@skills-v1.28.0", {
    ref: "refs/tags/skills-v1.28.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "739d43aa374efd62707498806e5beb6141fe2d8fae982cf8b21426c69dcdfd16",
    size: 4676,
  }],
  [django + "@" + guides127, {
    ref: guides127,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "67c1fcce9a0b6e57008714d5eef36b9d7c3eed1ec73528988a289bbe326f458d",
    size: 7993,
  }],
  [django + "@skills-v1.27.0", {
    ref: "refs/tags/skills-v1.27.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "ed379cf7127f88883eb7024dc40a7f41927aad8aec4da920cecb2006dce62b7f",
    size: 7917,
  }],
  [forecast + "@" + guides127, {
    ref: guides127,
    fixture: "1.27.0",
    source: "5626da43316abd46660c2ec2fb1328e03ad349b6a9028ab3b1a2a8811a51aa41",
    installed: "2b279d916bfd7e0c7b9d4352d3b66ff385e4a7c4a10498d9fa835e9e73ffaff4",
    size: 25399,
  }],
  [forecast + "@skills-v1.27.0", {
    ref: "refs/tags/skills-v1.27.0",
    fixture: "1.27.0",
    source: "5626da43316abd46660c2ec2fb1328e03ad349b6a9028ab3b1a2a8811a51aa41",
    installed: "f405001284c5f47ab073224316a306c903b25ab4ad24ab834e4489f8427db976",
    size: 25323,
  }],
  [implementation + "@" + guides127, {
    ref: guides127,
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "d9896f066d3f86e7cb65715547d639e1ed07d30c42483df4434e74c7ca3f5120",
    size: 32278,
  }],
  [implementation + "@skills-v1.27.0", {
    ref: "refs/tags/skills-v1.27.0",
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "d4e8925c308c4459489efd7dd0edb4e48b956f7f5089a0af98ce2f19b7b2559f",
    size: 32202,
  }],
  [pydantic + "@" + guides127, {
    ref: guides127,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "9a3e0e53f2be4a179e0b14fbf057d7766119a23b80fb5fb249c2820a111f5545",
    size: 4752,
  }],
  [pydantic + "@skills-v1.27.0", {
    ref: "refs/tags/skills-v1.27.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "babe9fa2b426117aae190c4e87b815ad9d8db2a1bdcf67f4f7c34e76704d151e",
    size: 4676,
  }],
  [django + "@" + guides126, {
    ref: guides126,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "32e4239b553b8a3e45ae62750ed58464e7590501ea79e962498328374ac26ade",
    size: 7993,
  }],
  [django + "@skills-v1.26.0", {
    ref: "refs/tags/skills-v1.26.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "db7179acc7fe733f0b844c8d329e59ba5c837a8ab93767b1f7de025ff5de12a2",
    size: 7917,
  }],
  [forecast + "@" + guides126, {
    ref: guides126,
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "df9f0909987589235307342b512cfa77f7f6cc51709e1f9f577b57648e0dc829",
    size: 24097,
  }],
  [forecast + "@skills-v1.26.0", {
    ref: "refs/tags/skills-v1.26.0",
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "a06a787e1cdea6e1638e0d3f36f5411de9f9a8b0a3b72d036e6f631c028abc97",
    size: 24021,
  }],
  [implementation + "@" + guides126, {
    ref: guides126,
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "a0b80daf57563af7c3e7e6069e0de73398b7cc246696f38d9dfccbaf4b343983",
    size: 32278,
  }],
  [implementation + "@skills-v1.26.0", {
    ref: "refs/tags/skills-v1.26.0",
    fixture: "1.29.0",
    source: "51ef14a6e395d2e068d61086a3fa1caedee165e403786b693a51181b277d2a9b",
    installed: "5d4d04018d90fe856f6cc739a1553e36d9a44aa550a456d74bed11df576ab69c",
    size: 32202,
  }],
  [pydantic + "@" + guides126, {
    ref: guides126,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "814515efe40727445f8381da8b170b6074d9d7593802ca9f2b5bcd0e33ce69fd",
    size: 4752,
  }],
  [pydantic + "@skills-v1.26.0", {
    ref: "refs/tags/skills-v1.26.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "033584448265a526a1767f6b3dd2ef1cc868bf8ed4c176273d7c84db6edc9b50",
    size: 4676,
  }],
  [django + "@" + guides125, {
    ref: guides125,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "10d7230735586fe0c8eddc5e92f426cfdb6dc7bb9210a084bc1d68cc50fd71f1",
    size: 7993,
  }],
  [django + "@skills-v1.25.0", {
    ref: "refs/tags/skills-v1.25.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "b40ea3c43021c4ad953d70f6d7735b468a9fd9706eb0351f5bf175b30308a3df",
    size: 7917,
  }],
  [forecast + "@" + guides125, {
    ref: guides125,
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "e0a2a0707e5cc158f2492f876445cfada7a6cd78be004ee1a3b316b192cd204e",
    size: 24097,
  }],
  [forecast + "@skills-v1.25.0", {
    ref: "refs/tags/skills-v1.25.0",
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "c5ab880a81b26142daba020e2f465841a56b73174d42c554cdf57fb728aa396f",
    size: 24021,
  }],
  [implementation + "@" + guides125, {
    ref: guides125,
    fixture: "1.24.0",
    source: "339ea15db9c2ee7f8cf3eb2bbde46ce80bf251a192ecd7fe71e5c5b4d6118b03",
    installed: "ee3dfbc64ad62c38a9b4cf1d96b6547ab3b07b85910d76c87a10a2f9814eb2a2",
    size: 32629,
  }],
  [implementation + "@skills-v1.25.0", {
    ref: "refs/tags/skills-v1.25.0",
    fixture: "1.24.0",
    source: "339ea15db9c2ee7f8cf3eb2bbde46ce80bf251a192ecd7fe71e5c5b4d6118b03",
    installed: "d46cfc8c82e8e6d35b7f74365bd6f9a4f15dd612ae509b5d5dd522abe62067b3",
    size: 32553,
  }],
  [pydantic + "@" + guides125, {
    ref: guides125,
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "daf6039188e131d8e12ddd939e7c43fb50b1383abbda4b7f2ba1ccec824eefe6",
    size: 4752,
  }],
  [pydantic + "@skills-v1.25.0", {
    ref: "refs/tags/skills-v1.25.0",
    source: "9cef8a64ba92397d486b36c6b7347f58641c9338e3767586bfc26abce68747fc",
    installed: "aa7ea07c2d51270d70969d3e037dde5fa51d620bb57c3a3783aca2989cda63e6",
    size: 4676,
  }],
  [django + "@" + guides124, {
    ref: guides124,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "f9138745b1518afa68a652be613579271294baadde9eff5227e8bbca0a1ece14",
    size: 7993,
  }],
  [django + "@skills-v1.24.0", {
    ref: "refs/tags/skills-v1.24.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "8daeecc68b10054f87cc65335d3d93a6ebdee5dda9363886e30b3ee544934c04",
    size: 7917,
  }],
  [forecast + "@" + guides124, {
    ref: guides124,
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "9871aa810ea9450a32605745c131b4e88b8ca615cd87c53f43fa5bfb0c0e9775",
    size: 24097,
  }],
  [forecast + "@skills-v1.24.0", {
    ref: "refs/tags/skills-v1.24.0",
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "55f1e336fb06923c9ea8929aa36396b147cf449a71ec41ae26e724ba26b3cc99",
    size: 24021,
  }],
  [implementation + "@" + guides124, {
    ref: guides124,
    fixture: "1.24.0",
    source: "339ea15db9c2ee7f8cf3eb2bbde46ce80bf251a192ecd7fe71e5c5b4d6118b03",
    installed: "500a6d7e07601a112f9900327d062eea9e2fbd37ce3fdc66e199464b93115b74",
    size: 32629,
  }],
  [implementation + "@skills-v1.24.0", {
    ref: "refs/tags/skills-v1.24.0",
    fixture: "1.24.0",
    source: "339ea15db9c2ee7f8cf3eb2bbde46ce80bf251a192ecd7fe71e5c5b4d6118b03",
    installed: "63d409135ae83a981148cbba17894bc5d65ae0437f85a25561c3bb9f8a6f0e46",
    size: 32553,
  }],
  [django + "@" + guides123, {
    ref: guides123,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "85f0dd32ee789849e0fb41bd79a48320ca62a068dc30c9deb6bc9a130ab9c01f",
    size: 7993,
  }],
  [django + "@skills-v1.23.0", {
    ref: "refs/tags/skills-v1.23.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "938195789c47830670559aebff2146a72530cf8e2e60c6e939ca61c2f9bc825b",
    size: 7917,
  }],
  [forecast + "@" + guides123, {
    ref: guides123,
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "be258b590a7ede40beb0471cd66d021aa31c39af7811826411aef986cc725924",
    size: 24097,
  }],
  [forecast + "@skills-v1.23.0", {
    ref: "refs/tags/skills-v1.23.0",
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "801b17f6b925b0a2452d7e221538da9a45fc003666260367352c35ca1fcf8120",
    size: 24021,
  }],
  [implementation + "@" + guides123, {
    ref: guides123,
    source: "b26544750e58955830698bd0ddfcd9dd616077f50a6ea8e3497bc4d80bce6578",
    fixture: "1.23.0",
    installed: "3c11dfc6671eacac35e2c0b18477ecdc6c1f0aee042aea21fd1c71ed2496b8ef",
    size: 31940,
  }],
  [implementation + "@skills-v1.23.0", {
    ref: "refs/tags/skills-v1.23.0",
    source: "b26544750e58955830698bd0ddfcd9dd616077f50a6ea8e3497bc4d80bce6578",
    fixture: "1.23.0",
    installed: "2067dd7717f9ce5f113a76799ba3fff18cae00fa7f94dbf4038f5a132a170006",
    size: 31864,
  }],
  [django + "@" + guides122, {
    ref: guides122,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "4bbcc01c1cc073ef881c77eb73fce0fa8fcbe88e79abd8aba49df0e060de0aea",
    size: 7993,
  }],
  [django + "@skills-v1.22.0", {
    ref: "refs/tags/skills-v1.22.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "0da080276dd513eab0bcaab1154f9b416e1d77423ef0f9703c28a9e7d1fee3db",
    size: 7917,
  }],
  [forecast + "@" + guides122, {
    ref: guides122,
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "1fbee08a8feda9a0c61c51c036f851a398de84b5b59d29c53d0f41724fa05f7a",
    size: 24097,
  }],
  [forecast + "@skills-v1.22.0", {
    ref: "refs/tags/skills-v1.22.0",
    fixture: "1.22.0",
    source: "34ab1699c2408f4414d710bad0acf74cc49704ca08076cc93c3008415e00e502",
    installed: "d7e3597f1b732600fd3e78369922bbb1045e15822753095b9c435fe95f248bdd",
    size: 24021,
  }],
  [implementation + "@" + guides122, {
    ref: guides122,
    source: "6654a29b5f008da5058c9869d55240c7ba191ec4ca8bfdf47f6f5229ab8ec60b",
    fixture: "1.22.0",
    installed: "79d2f17126875c4cd2a93d4b7eed9b8bbfeb5a3388176d02952c255a13b5e36b",
    size: 30368,
  }],
  [implementation + "@skills-v1.22.0", {
    ref: "refs/tags/skills-v1.22.0",
    source: "6654a29b5f008da5058c9869d55240c7ba191ec4ca8bfdf47f6f5229ab8ec60b",
    fixture: "1.22.0",
    installed: "e584fd8a52a50a2f009b733f7a70e02ffb671fbf41b6ba7be819d5714db573d2",
    size: 30292,
  }],
  [django + "@" + guides121, {
    ref: guides121,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "65d8f59b46abd67305a5c55a7da7eac1b4ee33bcc408b8c721f05a7c4890d7f3",
    size: 7993,
  }],
  [django + "@skills-v1.21.0", {
    ref: "refs/tags/skills-v1.21.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "09b36ca418553d4cdd54130ca6bd2599ce092bc5c363e0b66a804f64affd6cae",
    size: 7917,
  }],
  [forecast + "@" + guides121, {
    ref: guides121,
    source: "3da45c0809dc5b658ee3c7a4b1c932e24e707443b4db783f42e28cc9879c0ea1",
    fixture: "1.21.0",
    installed: "26cea36fb3681d13b42d840c208e3f0fd19a3d96781c3eaa4674b6a4eeddb8b1",
    size: 23239,
  }],
  [forecast + "@skills-v1.21.0", {
    ref: "refs/tags/skills-v1.21.0",
    source: "3da45c0809dc5b658ee3c7a4b1c932e24e707443b4db783f42e28cc9879c0ea1",
    fixture: "1.21.0",
    installed: "30c38522df0ecdfa434ae1451f297985319a17faddc1ebc3e005a71bdefea3bb",
    size: 23163,
  }],
  [implementation + "@" + guides121, {
    ref: guides121,
    source: "3c3f6e71eb3c3cd7efea9b86190b4403796d49154b282797daa9b433a12d6ffa",
    fixture: "1.21.0",
    installed: "865533d85e5f416616ab109aa5c80f0f4161b179634d87a6314a4e7c87b10dd5",
    size: 29648,
  }],
  [implementation + "@skills-v1.21.0", {
    ref: "refs/tags/skills-v1.21.0",
    source: "3c3f6e71eb3c3cd7efea9b86190b4403796d49154b282797daa9b433a12d6ffa",
    fixture: "1.21.0",
    installed: "8f6b2e2ea9c896fba1de40094c4d02e21ca782d9eacfdddef6f3e7a5f3f83ee3",
    size: 29572,
  }],
  [django + "@" + guides120, {
    ref: guides120,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "7a721b0398a7ef62b947bac93bb41eb1c5162c74511e3ba64fee6ee08134b9ab",
    size: 7993,
  }],
  [django + "@skills-v1.20.0", {
    ref: "refs/tags/skills-v1.20.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "b4a025d4c537ce0af78b1b687d18e46e1efac751d79460df46e632ce2188d5be",
    size: 7917,
  }],
  [forecast + "@" + guides120, {
    ref: guides120,
    source: "3da45c0809dc5b658ee3c7a4b1c932e24e707443b4db783f42e28cc9879c0ea1",
    fixture: "1.21.0",
    installed: "979d4e7f3b6a8779972e53128080c7fc3ed1cd851f9d4b1d22d4b77f60368a57",
    size: 23239,
  }],
  [forecast + "@skills-v1.20.0", {
    ref: "refs/tags/skills-v1.20.0",
    source: "3da45c0809dc5b658ee3c7a4b1c932e24e707443b4db783f42e28cc9879c0ea1",
    fixture: "1.21.0",
    installed: "6a1f814be1895fd7dd17c0949f0751d5aecb3687788e23784bc4a220713e850a",
    size: 23163,
  }],
  [implementation + "@" + guides120, {
    ref: guides120,
    source: "983e613ce02d355e7071477c7a23c434731750f015838c31fd2a24d420763436",
    fixture: "1.20.0",
    installed: "486c38a53173df5b004d53c54b00e6be60658bb4c2c01c8160a2d3c000c73d2d",
    size: 29886,
  }],
  [implementation + "@skills-v1.20.0", {
    ref: "refs/tags/skills-v1.20.0",
    source: "983e613ce02d355e7071477c7a23c434731750f015838c31fd2a24d420763436",
    fixture: "1.20.0",
    installed: "f53dbbd5ff379b6a6108dd785f495732f94f6bd9a38334d70bb666a919868f29",
    size: 29810,
  }],
  [django + "@" + guides119, {
    ref: guides119,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "c27aa896fb4af4133e4db876bac5767697bd5062473c59449cfaba08677f909b",
    size: 7993,
  }],
  [django + "@skills-v1.19.0", {
    ref: "refs/tags/skills-v1.19.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "ccbf9fa29ebcb31706b1d55590cb2384b3388f76db1d61f842295eea20ae5cd5",
    size: 7917,
  }],
  [forecast + "@" + guides119, {
    ref: guides119,
    source: "7a17138cab6b592bcc355ca216f7888d8496a67261162774024ba3bd1612a64f",
    fixture: "1.19.0",
    installed: "3d6617a0ee432acafb2651af4a2d7de8e7c23676d2372a8701c100b9d3d9fe48",
    size: 19895,
  }],
  [forecast + "@skills-v1.19.0", {
    ref: "refs/tags/skills-v1.19.0",
    source: "7a17138cab6b592bcc355ca216f7888d8496a67261162774024ba3bd1612a64f",
    fixture: "1.19.0",
    installed: "d920e93041fe0da91b722b3d66ab6b12e2c699f00f24c9751d39185518388033",
    size: 19819,
  }],
  [implementation + "@" + guides119, {
    ref: guides119,
    source: "dfa9bf770e47be57d47028ae390e23c352f92744195c9d9b20b1ba213d0470f6",
    fixture: "1.19.0",
    installed: "9a50e9d3e06469d59aa94d3db2e9a01f6d1c941da12e294308ce38b8b0a20c0f",
    size: 29920,
  }],
  [implementation + "@skills-v1.19.0", {
    ref: "refs/tags/skills-v1.19.0",
    source: "dfa9bf770e47be57d47028ae390e23c352f92744195c9d9b20b1ba213d0470f6",
    fixture: "1.19.0",
    installed: "259fe0e452c8004cdc99f5773ffa5bf7e01cdb8222c8b964ccf9ba587394461a",
    size: 29844,
  }],
  [django + "@" + guides118, {
    ref: guides118,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "420ce09662ac05a4050de41ba27ea9930e2673dc722f287ab1a724c2ed7a3cdc",
    size: 7993,
  }],
  [django + "@skills-v1.18.0", {
    ref: "refs/tags/skills-v1.18.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "710309bd276b66cc604d4e3e7d87b1136d1eb775fc16d1b2b922d6f258a724d1",
    size: 7917,
  }],
  [forecast + "@" + guides118, {
    ref: guides118,
    source: "7a17138cab6b592bcc355ca216f7888d8496a67261162774024ba3bd1612a64f",
    fixture: "1.19.0",
    installed: "1ccaebb0a998f65460d241ff3e22802e64cc4afab4960b265cd10768a703f4c1",
    size: 19895,
  }],
  [forecast + "@skills-v1.18.0", {
    ref: "refs/tags/skills-v1.18.0",
    source: "7a17138cab6b592bcc355ca216f7888d8496a67261162774024ba3bd1612a64f",
    fixture: "1.19.0",
    installed: "1798b6d128bc175bf90434a5c06179b86d75e674b4b85b8d5b878d43dad5557b",
    size: 19819,
  }],
  [implementation + "@" + guides118, {
    ref: guides118,
    fixture: "1.18.0",
    source: "b50ccb0be086a7c500d9f4e2e83d7b2a574f0e646bc660d7bcf2395bc5723de2",
    installed: "be5217320e37420e646846e2003683f2a692cb3095124bb9f73997f2397bf7a9",
    size: 29603,
  }],
  [implementation + "@skills-v1.18.0", {
    ref: "refs/tags/skills-v1.18.0",
    fixture: "1.18.0",
    source: "b50ccb0be086a7c500d9f4e2e83d7b2a574f0e646bc660d7bcf2395bc5723de2",
    installed: "c5c01a430f22ad0742d41991201359910c59ec076b64da13bc092555eb425170",
    size: 29527,
  }],
  [django + "@" + guides117, {
    ref: guides117,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "39866c539b8b793e09ca6fd1474031cea5cb082bd6bc76c1bccfee046ef4d9f3",
    size: 7993,
  }],
  [django + "@skills-v1.17.0", {
    ref: "refs/tags/skills-v1.17.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "fb4de35d0904a575ec2ca9c5b5038ec5ba34331a55ac04ad2d729fd8b4ebb80a",
    size: 7917,
  }],
  [forecast + "@" + guides117, {
    ref: guides117,
    fixture: "1.17.0",
    source: "482a71d61ffbcead70e4b6a58d190158e299303aab7772a97b566fac83a9f0c0",
    installed: "9cd97cd96d20fbe53dd41280920b267d98d92a5fa9cc4a7d8351348fecc4d6e0",
    size: 18633,
  }],
  [forecast + "@skills-v1.17.0", {
    ref: "refs/tags/skills-v1.17.0",
    fixture: "1.17.0",
    source: "482a71d61ffbcead70e4b6a58d190158e299303aab7772a97b566fac83a9f0c0",
    installed: "572137ea9da65018f4a7b6304e5187129ee4bff5a143ca536a9797a73f58ae87",
    size: 18557,
  }],
  [implementation + "@" + guides117, {
    ref: guides117,
    fixture: "1.17.0",
    source: "332bfd8a59a517732bc5665326cf85044313f7c0bc44fc1c6b1d3e18c13ba7db",
    installed: "7b0c185f441ee49481c8f9ffd290ba0f17318596c95246af0b202697d81266da",
    size: 29681,
  }],
  [implementation + "@skills-v1.17.0", {
    ref: "refs/tags/skills-v1.17.0",
    fixture: "1.17.0",
    source: "332bfd8a59a517732bc5665326cf85044313f7c0bc44fc1c6b1d3e18c13ba7db",
    installed: "9a4ad742595f51760269c8756342e94af0d3e6f3388cd41056c1ada8471e5a85",
    size: 29605,
  }],
  [django + "@" + guides116, {
    ref: guides116,
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "0fe0a40b3af13edad978ab4e2f818562567fb2631d5fb97d1f5be455f7c5d77d",
    size: 7993,
  }],
  [django + "@skills-v1.16.0", {
    ref: "refs/tags/skills-v1.16.0",
    source: "b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630",
    installed: "6b4f6445ee41fe788f5da14077e58657c7f12c98e887df69ae8e9ab874f6138d",
    size: 7917,
  }],
  [forecast + "@" + guides116, {
    ref: guides116,
    fixture: "1.17.0",
    source: "482a71d61ffbcead70e4b6a58d190158e299303aab7772a97b566fac83a9f0c0",
    installed: "cd2692adadbb02d196df6b1273da07e801edf1f46448bc65e1d87c184b6623ff",
    size: 18633,
  }],
  [forecast + "@skills-v1.16.0", {
    ref: "refs/tags/skills-v1.16.0",
    fixture: "1.17.0",
    source: "482a71d61ffbcead70e4b6a58d190158e299303aab7772a97b566fac83a9f0c0",
    installed: "0ca83f2b52f54abd2fe125570f133a604d09dcbd8ce6a3c76bdff45124e5ed1c",
    size: 18557,
  }],
  [implementation + "@" + guides116, {
    ref: guides116,
    fixture: "1.16.0",
    source: "8f1414d163d023e75079d2061c55ddd91365e931925df8335d42ef2cc0836e28",
    installed: "cd0c5bb1dd81332fc2473f6584475e875a1b2ce83523ac17798e0f569d8dce60",
    size: 27117,
  }],
  [implementation + "@skills-v1.16.0", {
    ref: "refs/tags/skills-v1.16.0",
    fixture: "1.16.0",
    source: "8f1414d163d023e75079d2061c55ddd91365e931925df8335d42ef2cc0836e28",
    installed: "6cb27a8fe40cb72db9400206f3a4f6eaeb2e01e89107f8bcfad7835b9ca85246",
    size: 27041,
  }],
  [django + "@" + guides115, {
    ref: guides115,
    fixture: "1.15.0",
    source: "681cb72a94ee56e4aabd0ce044442d7a415541ab974c72f5b7e298af470901d1",
    installed: "bbdc99245f8e367c429f93190808662e2f56fbdd7dee5e5a6681348c5d1f751b",
    size: 6490,
  }],
  [django + "@skills-v1.15.0", {
    ref: "refs/tags/skills-v1.15.0",
    fixture: "1.15.0",
    source: "681cb72a94ee56e4aabd0ce044442d7a415541ab974c72f5b7e298af470901d1",
    installed: "7e2059c0d186670806c275520a28b7df6e916e099eacf905cfc268a98c96afe0",
    size: 6414,
  }],
  [forecast + "@" + guides115, {
    ref: guides115,
    fixture: "1.15.0",
    source: "3cbc51b9d2defdf58a67a391b5e042f9750433160dd09cbbdc3420c93e032208",
    installed: "ea4a41128b1270ad113450c9527c5a320a40bd47788e530a7c50cd10202ac3c6",
    size: 18236,
  }],
  [forecast + "@skills-v1.15.0", {
    ref: "refs/tags/skills-v1.15.0",
    fixture: "1.15.0",
    source: "3cbc51b9d2defdf58a67a391b5e042f9750433160dd09cbbdc3420c93e032208",
    installed: "63c34b5efd6f58ca6088d9efc1fd28b2578f68796a9689934dc914f378e6ef86",
    size: 18160,
  }],
  [implementation + "@" + guides115, {
    ref: guides115,
    fixture: "1.15.0",
    source: "044ea3981b584ec37a611ce73ef8e01fb7750d9d27af52e7947ac91b3431fa2d",
    installed: "8612571f84e48a789802c5e1f20500cb284758e005ea73d513a872b41f6c3587",
    size: 24817,
  }],
  [implementation + "@skills-v1.15.0", {
    ref: "refs/tags/skills-v1.15.0",
    fixture: "1.15.0",
    source: "044ea3981b584ec37a611ce73ef8e01fb7750d9d27af52e7947ac91b3431fa2d",
    installed: "327cfbec8d907a8e7588bda4022b505acaf244330aa187108e1fac0c246147a8",
    size: 24741,
  }],
  [forecast + "@" + guides114, {
    ref: guides114,
    fixture: "1.15.0",
    source: "3cbc51b9d2defdf58a67a391b5e042f9750433160dd09cbbdc3420c93e032208",
    installed: "61a9ffb9bc4d53782eef71be45fceaea633a08f70737349b4c51332a6bc4e3ee",
    size: 18236,
  }],
  [forecast + "@skills-v1.14.0", {
    ref: "refs/tags/skills-v1.14.0",
    fixture: "1.15.0",
    source: "3cbc51b9d2defdf58a67a391b5e042f9750433160dd09cbbdc3420c93e032208",
    installed: "75318bccfa2aef899a5944d75a7125ace13ca1da70fe0fd16576495c57742926",
    size: 18160,
  }],
  [implementation + "@" + guides114, {
    ref: guides114,
    fixture: "1.14.0",
    source: "cdcc9a0b9715ed7e29dfe33643968f9f73a39054829315cee452e96dcefdc8ba",
    installed: "2c17705fad8002355bf5f385339c3e89bd567dfcea71def0d640d3bf60308f9e",
    size: 22028,
  }],
  [implementation + "@skills-v1.14.0", {
    ref: "refs/tags/skills-v1.14.0",
    fixture: "1.14.0",
    source: "cdcc9a0b9715ed7e29dfe33643968f9f73a39054829315cee452e96dcefdc8ba",
    installed: "d072b005280c53af1c8c6c019d3fc1a5cca70ae1cc87f7ec78f2b329eff54d83",
    size: 21952,
  }],
  [forecast + "@" + guides113, {
    ref: guides113,
    fixture: "1.13.0",
    source: "cc4ae6ab95972b50d5db96cbbd1fc7adbbea65b915b3c062316bb7824ae5c62b",
    installed: "5966078b19a5af8a78a3635ef293646d1bef5f9469d037dcc88d7f5423cf6cd8",
    size: 16431,
  }],
  [forecast + "@skills-v1.13.0", {
    ref: "refs/tags/skills-v1.13.0",
    fixture: "1.13.0",
    source: "cc4ae6ab95972b50d5db96cbbd1fc7adbbea65b915b3c062316bb7824ae5c62b",
    installed: "e8d5e0cb0d21183f00c8440c9f5ee56af8d2885371f1845f9887596637090062",
    size: 16355,
  }],
  [implementation + "@" + guides113, {
    ref: guides113,
    fixture: "1.13.0",
    source: "91bcad109cfe8463ca3bbd75e954ff53f414a58ddde317781e773486706cde04",
    installed: "d8550f1fba8460d1a7bc203821b77e4677ce5771aafb72c455e85463bf8dbee0",
    size: 18440,
  }],
  [implementation + "@skills-v1.13.0", {
    ref: "refs/tags/skills-v1.13.0",
    fixture: "1.13.0",
    source: "91bcad109cfe8463ca3bbd75e954ff53f414a58ddde317781e773486706cde04",
    installed: "faaa5d97f996881037dd21ac09761cd6ee789314dad0a802bbd9bca28531184c",
    size: 18364,
  }],
  [forecast + "@" + guides112, {
    ref: guides112,
    fixture: "1.12.0",
    source: "20c8d65cd0f7ebb0e450647450e4235b7f24924b5c8774413a942f44126bbdab",
    installed: "67cf64bfded587a1ac2c7f2e5874c74ee3b0a60eee019f1871fc7466e07507d7",
    size: 13645,
  }],
  [forecast + "@skills-v1.12.0", {
    ref: "refs/tags/skills-v1.12.0",
    fixture: "1.12.0",
    source: "20c8d65cd0f7ebb0e450647450e4235b7f24924b5c8774413a942f44126bbdab",
    installed: "0a1112078a0f638ff632f01721a033b8d75188171a328dea64904a6326281fa2",
    size: 13569,
  }],
  [implementation + "@" + guides112, {
    ref: guides112,
    fixture: "1.12.0",
    source: "0ca83fb3fbbdebe7fec1e96cafa0eb1ff221b5927a2a59df9372f68f1f562e13",
    installed: "fba2384a8896c831175fb3500d2b304acf2c2e0f225d3b6b5c588505124091ad",
    size: 17317,
  }],
  [implementation + "@skills-v1.12.0", {
    ref: "refs/tags/skills-v1.12.0",
    fixture: "1.12.0",
    source: "0ca83fb3fbbdebe7fec1e96cafa0eb1ff221b5927a2a59df9372f68f1f562e13",
    installed: "4f3e2fba303eeccc5be32bbd74839bed8d80b760d8dcac30c460c52c4af640b3",
    size: 17241,
  }],
  [pinnedForecast, {
    ref: calculationRef,
    fixture: "c0c9886",
    source: "14e71402195c2efd2ec5ac69e57550a17f965378e02cbf2f9e6d60b631347c4f",
    installed: "b092a98889dd48a3028789782bbd2438b81a261b3a0c646c66447bac48aaf30c",
    size: 11570,
  }],
  [forecast + "@skills-v1.11.0", {
    ref: "refs/tags/skills-v1.11.0",
    fixture: "c0c9886",
    source: "14e71402195c2efd2ec5ac69e57550a17f965378e02cbf2f9e6d60b631347c4f",
    installed: "9a184e3668a5fd0553ef6c1c848170f6ee737d60ccb6cfe2faffdb97e968e9cd",
    size: 11494,
  }],
  [forecast + "@skills-v1.10.0", {
    ref: "refs/tags/skills-v1.10.0",
    fixture: "534e444",
    source: "3f5ecb13a70490cffb5345effae2a01a4b9e93c7b6ccca753a713da06cc95727",
    installed: "e1d55dbd3e4866ac5f73d7bd35688daed42d7bbedaed1060416e55ee1e2dac15",
    size: 9684,
  }],
  [forecast + "@" + forecastRef, {
    ref: forecastRef,
    fixture: "534e444",
    source: "3f5ecb13a70490cffb5345effae2a01a4b9e93c7b6ccca753a713da06cc95727",
    installed: "cef6884f6274af3aefc15115f283c64deca29972cc1502944439c3bc63ea4c72",
    size: 9760,
  }],
  [forecast + "@" + editableForecastRef, {
    ref: editableForecastRef,
    fixture: "25fed65",
    source: "468e1dd9288b9682bbe3e09428295424e2b876e4edab85700c4bd442397cf6b3",
    installed: "535c1101124225655abc00231c4dda85107104b3fddbe20c014d4935f5352f32",
    size: 9049,
  }],
  [forecast + "@" + approvalForecastRef, {
    ref: approvalForecastRef,
    fixture: "148c67d",
    source: "7b586542b53da1f5a7b73a982fba3f0ff5399c6f30baaa90997ec2bfefb374fb",
    installed: "0016cd29af3b0c3d56ad1743163a7d50bca79837bf61a433266aa8e3d6a1448b",
    size: 8317,
  }],
  [forecast + "@" + standaloneForecastRef, {
    ref: standaloneForecastRef,
    fixture: "1.5.0",
    source: "d8b11d83a59197c6c9e616bce264c0559c434603e38fa7a194796af0910b945d",
    installed: "6722e109481fc0417894083a26edbd2368904ceacc6c49fe843d5ea495062824",
    size: 6684,
  }],
  [forecast + "@" + waitForecastRef, {
    ref: waitForecastRef,
    fixture: "1.4.0",
    source: "ac5ac0e2e0b9064c38414028957b4720719c9674494026ed904fe054cb863287",
    installed: "1684cc655a1e6a0e89bed389b41b06daeb9cf14fa7f2b99ba7753188c4fc3073",
    size: 6257,
  }],
  [forecast + "@" + releaseForecastRef, {
    ref: releaseForecastRef,
    fixture: "1.3.0",
    source: "e1838bb9684014f369c1bb20d2a7e3190cf1ce073d3477901f6578e184cb2f4b",
    installed: "289249257439408a77ab0a87c1d7d94727e11a0b813f5281a3f772a00a6265a5",
    size: 4920,
  }],
  [forecast + "@" + previousForecastRef, {
    ref: previousForecastRef,
    fixture: "1.3.0",
    source: "e1838bb9684014f369c1bb20d2a7e3190cf1ce073d3477901f6578e184cb2f4b",
    installed: "6ad849660e30fef3a9c5164689c431fef5636e73d7b28bfd52b8bf0002aaf6e5",
    size: 4920,
  }],
  [taggedWorker, {
    ref: "refs/tags/skills-v1.11.0",
    fixture: "1.10.0",
    source: "303f445f8ea084abcfc1be7f156682506059938ba8643faae76c00235c352fd9",
    installed: "4910b769e814658e9d57145e849533990e2beb7dffcdadf0a92346c58dec1f5e",
    size: 11448,
  }],
  [previousWorkerTag, {
    ref: "refs/tags/skills-v1.10.0",
    fixture: "1.10.0",
    source: "303f445f8ea084abcfc1be7f156682506059938ba8643faae76c00235c352fd9",
    installed: "b3873d0968f58494f1f7da250db1f1dc1cd096f32fe07cb10df40a2557f54f6f",
    size: 11448,
  }],
  [pinnedWorker, {
    ref: workerRef,
    fixture: "1.10.0",
    source: "303f445f8ea084abcfc1be7f156682506059938ba8643faae76c00235c352fd9",
    installed: "4aaee8135841a4c83e6faf29b99dc6d61bc0ca558e0af773beea358c7ad6b055",
    size: 11524,
  }],
  [worker190, {
    ref: worker190Ref,
    fixture: "1.9.0",
    source: "5bfef0cf3a44be11a0f968e5599eb82266bbbfbecb9ef414731d145c10a99a9a",
    installed: "eeefbd789a13778b2a88de46000367557f7ce71066caf8f41d01d2f3cfd56c0e",
    size: 10695,
  }],
  [worker180, {
    ref: worker180Ref,
    fixture: "1.8.0",
    source: "1bb2031f4ec4594289dd3bd6c14ef9598c8330af5dc06a74a9a6a3ca89410bf0",
    installed: "545254c79e8d25633337d9008f2d80f8bb796279798620cbfd7d8558f224a79e",
    size: 10603,
  }],
  [worker170, {
    ref: worker170Ref,
    fixture: "1.7.0",
    source: "1ab2085a0d84f9d45926a73e9a673535f08243d76e45f57ddf394a499665b9ab",
    installed: "c524872b0a11a9fb14b2add798f7ded0f9816d590728eb434e9b8b74dd263672",
    size: 9898,
  }],
  [worker161, {
    ref: worker161Ref,
    fixture: "1.6.1",
    source: "4c13f52c155e27028cb5bc882240b64386ec10cdff0a46c533ab2994a6e82fd3",
    installed: "892082104c9fc0dea73ee034b2412eadba4e25805a63cbe6b0a536007b22ed63",
    size: 9965,
  }],
  [worker160, {
    ref: worker160Ref,
    fixture: "1.6.0",
    source: "406cee4960634bdaa0fa965ab3c3e99f2aaef843598edaf2d227a93927ef1aef",
    installed: "26d607932a836f7f8ffd43c592aa94f5cebdf106dff1bb8d953334cc2fa86743",
    size: 9991,
  }],
  [worker150, {
    ref: worker150Ref,
    fixture: "1.5.0",
    source: "ad2ad38c0b6483bf7efc8634c04d5b1c12de2fa8bd2183c152c1cac3dd002867",
    installed: "5e86144a5432fef59305c6ec4e9485fb71c3dbd6c366ccb3882da24f1b75378a",
    size: 10084,
  }],
  [worker140, {
    ref: worker140Ref,
    fixture: "1.4.0",
    source: "e8630fb1aae656b2177258419f3e2c8923f9fe0bd1b0b8c798dffd1730393f64",
    installed: "84586bf20ade660938f575df3350e4a0c866eb0edb24f83fddccdd2c8934cb85",
    size: 7995,
  }],
  [releaseWorker, {
    ref: releaseWorkerRef,
    fixture: "1.3.0",
    source: "f08d9d8779168847a24447b7fd4bc0d72927d4adde137a99c683e6057b519d8f",
    installed: "f0671079a95feb42addaa474e68a19eda9837b5f32458e815bdd8d897e78f25e",
    size: 8076,
  }],
  [previousWorker, {
    ref: previousRef,
    fixture: "1.1.0",
    source: "1f1ef83d3c79c844c87ee434db8f48b6a8afcf127ccc4e2a5e59633d5d62c84d",
    installed: "cdeac8a5545da0d9d55c0cebd660ec74b522b1e3f83935148bd8bf27d45c2f9b",
    size: 6963,
  }],
  [legacyTag, {
    ref: "refs/tags/skills-v1.0.1",
    fixture: "1.0.1",
    source: "d39d999e437187fb705966040c6b6bbe093c2b75a7fad5e764f33884a6b6012a",
    installed: "4d4944e4ff8f3ef1cdb7cc637175fa283fe4fb6f22d649b6a7d63f8c491a6158",
    size: 4091,
  }],
  [implementation, {
    ref: "fec546c12838c6d315748eb86bcc35762f2ba2db",
    fixture: "1.0.1",
    source: "d39d999e437187fb705966040c6b6bbe093c2b75a7fad5e764f33884a6b6012a",
    installed: "51a790e262ca6184d82a2c8e143d1f7c72fe96b72c82933c7d41ffb5dd7dc192",
    size: 4108,
  }],
  ["diagnose-job-retries", {
    source: "90b313ef34fa30d2401c0c90e3558ee84bfc9b43d388089747904c481c1c58b0",
    installed: "5222b67bf0d865b315faa1b7c883308e6b1c312371aee9d13ebb95c435b5ddbe",
    size: 2718,
  }],
  ["primitive-background-jobs", {
    fixture: "1c8d8c0",
    source: "81cc9524918adfc73f123111ceb951adfd79d77bfb678907f9b54f9ec50ced0c",
    installed: "4db99b9f1f8612606e3b0b288172c857542931e3966b15d22e3ca6e81c244395",
    size: 3560,
  }],
]);
// The 1.37.0 snapshots also cover Django since 1.16.0 and FastAPI since 1.36.0.
// Share source bytes by reviewed digest, keeping each pin and tag's installed digest.
// FastAPI 1.38.0 through 1.40.0 share the 1.40.0 source.
// The Node guide has identical bytes in 1.42.0 through 1.44.0.
// FastAPI 1.42.0 through 1.46.0 share the 1.46.0 source.
// PostgreSQL 1.44.0 through 1.47.0 share the 1.47.0 source.
// PostgreSQL 1.53.0 through 1.55.0 share the 1.55.0 source.
// FastAPI 1.55.0 and Django 1.51.0 through 1.55.0 each share their 1.56.0 source.
// FastAPI 1.57.0 and 1.58.0 share the same guide.
// The 1.61.0 snapshots cover Node from 1.52.0, PostgreSQL from 1.56.0 and TypeScript at 1.61.0.
// FastAPI 1.60.0 through 1.62.0 share the same guide.
const sharedFixtures = new Map([
  ["9cfaf6bf31588d0cb044d14c6c98e12819031237e249986fe53d2331ed5710e8", "1.68.0"],
  ["92310de36f7ffd7694ebfe34749c3ea2736daaff97da4320a2e001a432c0b274", "1.67.0"],
  ["0f9a91ba537f3608ebe4123cc45bd2f7d536c40ab15848e83297d09888f0ce6f", "1.66.0"],
  ["84af5c080478494687bb95abb9764a73fd1e99dea0a5205a22bae11c2e87a890", "1.65.0"],
  ["82c4c9427a82748279c6692c54a49b83fc2d18b0e430df873e58218df85f744b", "1.64.0"],
  ["5923b1bd143a2179b764e2ad92cb4a8d3104de654dc6bc65ea9831fbc378ea99", "1.62.0"],
  ["bb425031f3a0a44ef5b32bbfd8cfbfe1e5fb793b77f2b01583268a7633975ab3", "1.61.0"],
  ["05043f9f21ea9fe4739a4f8ba0c35b9dfa30bcd317e48029d77d89f8bdcfca2e", "1.61.0"],
  ["044c6f9618c79ad1afd8b4280a1f040f6aacd684aab8790beb01c9728e149482", "1.61.0"],
  ["9401b1c889442a48aade2fb9b4c390c0227c84473d87347da05c035a381d39df", "1.59.0"],
  ["e4ce54b9fcb737fb926d63ce982a5ca79caa1e13478a45b84a88d9c2ee76e74e", "1.58.0"],
  ["287ab814147255e9b4e6febaf593dc76331212017c8e518cc6a0c9f5d49fce4d", "1.56.0"],
  ["fe70a0185217f73034f6be8f7ef91296d97782abdb772a2f6801b1fa083382bd", "1.56.0"],
  ["a26d6e77934f12f0e8a14a27947669983f5dfa0d2b2419ad4d00d5b505685266", "1.55.0"],
  ["b8995c079728b211696743ac05500fc886f96ca2b87e11311820b1e44b9e82a6", "1.54.0"],
  ["1433f7ae2b0104f9747dd20ec1d987b908da3ff8a1a4d0a47655b7ee145a37d1", "1.53.0"],
  ["5c0a8b43c8de21c6438694503f300b4f6afdd147caa94c6dae716c864f587f17", "1.52.0"],
  ["420cfa7d5160bf50f3942266d802e43f4bb370c8465de378c7a9a90df4a2d22c", "1.52.0"],
  ["a9bcff8e7c6a49ef68db28d570bd467b86110ed0fcd15c0596b8058d68809543", "1.51.0"],
  ["05c2daba12aceb75201ef77b1df8a130d95d58ab310d1779caad127678449133", "1.51.0"],
  ["1cc3da88656e234f47fbfb0062639a3002f441e89b09c993f17a82e901da9eb6", "1.51.0"],
  ["d0e7e4be87937a7a36af569bc2c39c644d329d30f5a4538409ecfc30637af929", "1.50.0"],
  ["93258cd6b86fbc3e3338954017a12dbcd4e42014d7cfac37afcec7dc17e1a4ba", "1.50.0"],
  ["dabbe89004f07869953324091883b47dff587ed50aa6e885d8bdd2eda0f6641b", "1.50.0"],
  // The approval guide and checklist were unchanged from 1.49.0 through 1.57.0.
  [approval157, "1.57.0"],
  // Both approval files were identical from 1.29.0 through 1.48.0.
  [approval148, "1.48.0"],
  // The Node and FastAPI guides were unchanged from 1.47.0 through 1.49.0.
  ["37f4de9dfec265da4223e95bceb4bbdb8654090848e3392f3655e0dae3874a2f", "1.49.0"],
  ["5682bf13842d6446ff3cebcb6f6efa86e6a6246326a0021a2c0a96e5463dfd82", "1.49.0"],
  ["4d07c4c955dd80733f8e182ad87e05c1c3c04bf1295096ba1d384d6c52e6be63", "1.47.0"],
  ["c9dcde40aba1a1b22138b4765ffb749b0cf22cc02afc6d544939afbd2c9e1757", "1.46.0"],
  ["c9faae72a165453e5f0155e4d2579342e848d9e362adf57a2b671d1889ad3991", "1.46.0"],
  ["715ef9f0d124c84ef4cadb48a43e88add312d4e87e17a50a9c94726365399c90", "1.45.0"],
  ["d751a02248c3a525d224889b6a68b618e233936896bbfaebc91edbbf0152706e", "1.44.0"],
  ["04aa20e0538d593f8b60a1c45a2bea44b2e46f78e620a55ecb2d5122ed647e48", "1.43.0"],
  ["d3787a72c2c037507874f53e692c131dfb398e8dd683c839d02cdbaec29f6b32", "1.42.0"],
  ["3bff821b4ce83503786e0b247b47a17bf513e2ffb605846b6e4164a0ed13cf91", "1.41.0"],
  ["6082752b597a82676c2bc40c920eb3005b657ce249e1471ffa9d627aaa0a5980", "1.41.0"],
  ["7c485596470339694a7d24f554b1e10c264f37dc4e149edba9138c6e79453949", "1.40.0"],
  ["2340845f6e984cdf42353caae2abad13b21d5fe37322ff43e5ed6754273d6504", "1.40.0"],
  ["610c662658ed3f9df7048c665c3fc8d2b04438cdd817fc29ae63c1f60072cb1c", "1.39.0"],
  ["b50612419dcf93fe87b43285656104fdf853aba5123c110a68d205f35b56515c", "1.39.0"],
  ["0a22c9fead72017337f002a80c3e6ff567b800fc18abec74548c4682b84e8867", "1.38.0"],
  ["b9776b1ca1ee56001f735e1cbc17594e189b82dbfdf303b63bdb3611c8623630", "1.37.0"],
  ["b7d346aa742f5e53093a7d8751ed4745614993751dccdba1656d530fcd9d0510", "1.37.0"],
  ["e749905863819198be6d7c1ae2322ec6ea1c9b15916c91187e32293c8af41a18", "1.37.0"],
]);
const synced = mode === "--synced-worker";
const pythonGit = mode === "--python-git";
const copilot = mode === "--copilot-worker";
const openclaw = mode === "--openclaw-worker";
const rawWorker = mode === "--worker-source";
const rawForecast = mode === "--fastapi-source";
const rawDjango = mode === "--django-source";
const rawPydantic = mode === "--pydantic-source";
const rawPostgres = mode === "--postgres-source";
const rawTypescript = mode === "--typescript-source";
const rawJavascript = mode === "--javascript-source";
const rawPython = mode === "--python-source";
const rawApproval = mode === "--approval-source";
const rawSource = rawWorker || rawForecast || rawDjango || rawPydantic || rawPostgres || rawTypescript || rawJavascript || rawPython || rawApproval;
const github = mode === "--gh-installed";
const singleChecklist = mode === "--installed-checklist";
const selection = github || singleChecklist ? targets.shift() : undefined;
const copy = github ? githubCopies.get(selection) : undefined;
if (rawWorker) clients.set("grok", ".grok");
if (rawSource || github) clients.set("opencode", ".agents");
if (github) {
  clients.set("kiro-cli", ".kiro");
  clients.set("junie", ".junie");
  clients.set("windsurf", ".windsurf");
  clients.set("devin", ".devin");
  for (const client of ["github-copilot", "cursor", "amp", "cline", "gemini-cli", "universal"]) clients.set(client, ".agents");
}
if (pythonGit) {
  const [ref, client] = targets;
  const pin = githubCopies.get(python + "@" + ref);
  assert(offline && project && targets.length === 2 && clients.has(client) &&
    /^[a-f0-9]{40}$/.test(ref) && pin?.ref === ref,
  "Use --offline --python-git PATH REVIEWED_COMMIT codex|claude-code");
  await checkLockedWorker(pin, project, python, client);
} else if (openclaw) {
  // Keep the original ZIP check pinned even if a different guide wins discovery.
  const ref = args[1] ?? guides148;
  assert(offline && args.length <= 2 && [guides148, guides161, guides162, guides163, guides164, guides165, guides166, guides167, guides168, "source"].includes(ref),
    "From the local agent workspace, use --offline --openclaw-worker with source or a reviewed 1.48.0, 1.61.0, 1.62.0, 1.63.0, 1.64.0, 1.65.0, 1.66.0, 1.67.0 or 1.68.0 commit");
  const pin = ref === "source" ? { source: workerSource, size: 32768 } : githubCopies.get(implementation + "@" + ref);
  await checkOpenClawWorker(pin);
} else if (synced || copilot) {
  // Never infer the expected revision from a project file or the installation.
  const ref = args[1] ?? workerRef;
  const selector = implementation + "@" + ref;
  const pin = githubCopies.get(selector);
  const commit = [workerRef, worker190Ref, guides112, guides113, guides114, guides115, guides116, guides117, guides118, guides119, guides120, guides121, guides122, guides123, guides124, guides125, guides126, guides127, guides128, guides129, guides130, guides131, guides132, guides133, guides134, guides135, guides136, guides137, guides138, guides139, guides140, guides141, guides142, guides143, guides144, guides145, guides146, guides147, guides148, guides149, guides150, guides151, guides152, guides153, guides154, guides155, guides156, guides157, guides158, guides159, guides160, guides161, guides162, guides163, guides164, guides165, guides166, guides167, guides168].includes(ref);
  const tagged = copilot && selector !== legacyTag && pin?.ref === "refs/tags/" + ref;
  assert(offline && args.length <= 2 && (commit || tagged),
    "From the project root, use --offline " + mode + " with an optional reviewed revision");
  if (synced) await checkLockedWorker(pin, ".", implementation, "codex");
  else await checkCopilotWorker(pin, tagged);
} else if (args.length) {
  const validMode = copy || rawSource || mode === "--installed" || (singleChecklist && Object.hasOwn(aliases, selection));
  assert(offline && validMode && project && targets.length &&
    targets.every(t => clients.has(t)) && new Set(targets.map(t => clients.get(t))).size === targets.length,
  "Use --offline with --installed PATH, --installed-checklist PATH NAME, " +
    "--worker-source PATH, --fastapi-source PATH, --django-source PATH, " +
    "--pydantic-source PATH, --postgres-source PATH, --typescript-source PATH, " +
    "--javascript-source PATH, --python-source PATH, --approval-source PATH " +
    "or --gh-installed PATH SKILL[@REV] " +
    `followed by one client per directory (${[...clients.keys()].join(", ")})`);
}
async function read(path) {
  const response = await fetch(site + path, {
    redirect: "error",
    headers: { DNT: "1" },
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, path);
  return Buffer.from(await response.arrayBuffer());
}
// Implementation skills contain commands and use separate pins. The two
// read-only aliases on the public site do not include them.
// Every registered GitHub install must verify a file. Keep the historical default
// for commands that omit a revision, even when a newer release is available.
const selectedGuide = selection?.split("@")[0];
if (github) {
  assert([implementation, forecast, django, pydantic, postgres, typescript, javascript, python, approval].includes(selectedGuide) || Object.hasOwn(aliases, selection),
    "No verifier for this GitHub install");
}
for (const [name, raw, sourceHash] of [
  [implementation, rawWorker, workerSource],
  [forecast, rawForecast, forecastSource],
  [django, rawDjango, djangoSource],
  [pydantic, rawPydantic, pydanticSource],
  [postgres, rawPostgres, postgresSource],
  [typescript, rawTypescript, typescriptSource],
  [javascript, rawJavascript, javascriptSource],
  [python, rawPython, pythonSource],
  [approval, rawApproval, approvalSource],
]) {
  if (!raw && selectedGuide !== name) continue;
  const dir = new URL("../skills/" + name + "/", import.meta.url);
  // Earlier releases retain their own source and installation metadata.
  const fixture = copy?.fixture ?? sharedFixtures.get(copy?.source);
  if (name === approval) {
    if (fixture) await checkAcceptance(new URL(`./fixtures/${name}-acceptance-${fixture}.txt`, import.meta.url), copy.source);
    else await checkApprovalFiles(fileURLToPath(dir), sourceHash);
  } else assert.deepEqual(await readdir(dir), ["SKILL.md"]);
  const bytes = await readFile(fixture
    ? new URL(`./fixtures/${name}-${fixture}.txt`, import.meta.url)
    : new URL("SKILL.md", dir));
  const digest = hash("sha256", bytes);
  if (raw) assert.equal(digest, sourceHash, name + " guide source changed");
  await checkCopies(name, bytes, "sha256:" + digest);
}
// Landing ships separately. Each digest pins the whole serialized index,
// including both descriptors. Retire the prior entry after verified rollout.
const siteReleases = new Map([
  ["f7e910c7ccfece42923760aaed7216e159529675af47b2a7cd2c80ce02146df3", "prior"],
  ["9ff0b5609229ed9bf7080be2eeac779769df2471d3e87540ff254e4d5a5cf1df", "disclosure"],
]);
const siteIndex = offline ? null : await read(index + "/index.json");
const siteRelease = offline ? null : siteReleases.get(hash("sha256", siteIndex));
if (!offline) assert(siteRelease, "Unrecognized website checklist index");
const skills = offline ? [] : JSON.parse(siteIndex).skills;
if (!offline) assert.deepEqual(skills.map(s => s.name).sort(), Object.keys(aliases).sort());
for (const [name, alias] of Object.entries(aliases)) {
  if (synced || pythonGit || copilot || openclaw || rawSource || (selection && selection !== name)) continue;
  const dir = new URL("../skills/" + name + "/", import.meta.url);
  assert.deepEqual(await readdir(dir), ["SKILL.md"]);
  const bytes = await readFile(new URL("SKILL.md", dir));
  const text = bytes.toString("utf8");
  const header = text.match(/^---\nname: ([a-z-]+)\ndescription: ([^\n]+)\n---\n/);
  assert.equal(header?.[1], name);
  // Dollar-prefixed digits are positional arguments when Claude Code loads a skill.
  assert.doesNotMatch(text, /\$\d/, "Use USD for prices in " + name);
  assert.doesNotMatch(text, /\x60\x60\x60|~~~|\b(curl|wget|npx|bash|powershell|sudo)\b|\.(mjs|sh|exe)\b|<script|\b(hooks|allowed-tools):/i);
  for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g)) {
    assert.equal(new URL(target).origin, site);
    assert.ok(["/limits", "/pricing", "/background-jobs/nextjs-export-timeout"].includes(new URL(target).pathname));
  }
  if (name === "diagnose-job-retries") {
    for (const verdict of ["duplicate", "one_confirmed", "unknown"]) assert.ok(text.includes(verdict));
    assert.match(text, /read-only/);
    assert.match(text, /synthetic/);
  } else {
    assert.match(text, /no general internet access/);
    assert.match(text, /existing worker/);
    assert.match(header[2], /^A checklist from Primitive Systems /);
    assert.match(text, /Primitive Systems maintains this guide and charges for hosted jobs/);
    assert.doesNotMatch(text, /independent recommendation/i);
    assert.match(text, /USD 0\.0001 per billed second/);
    assert(text.includes("USD " + ((300 * 600 + 30 * 60) * 0.0001).toFixed(2)));
  }
  // A historical website or GitHub CLI pin never authorizes old raw files.
  const pin = githubCopies.get(name);
  const currentSource = name === "primitive-background-jobs"
    ? "ad8ef670aeb798c284b1ac96088162abca4db4878bda845c0e83f0e30fff4c9e"
    : pin.source;
  assert.equal(hash("sha256", bytes), currentSource, name + " checklist source changed");
  const prior = name === "primitive-background-jobs" && (github || siteRelease === "prior");
  const expected = prior
    ? await readFile(new URL(`./fixtures/${name}-${pin.fixture}.txt`, import.meta.url))
    : bytes;
  const digest = "sha256:" + hash("sha256", expected);
  if (prior) assert.equal(digest, "sha256:" + pin.source, "Prior checklist fixture changed");
  if (!offline) {
    const route = index + "/" + name + "/SKILL.md";
    const item = skills.find(s => s.name === name);
    assert.equal(item.url, site + route);
    assert.equal(item.type, "skill-md");
    assert.equal(item.description, expected.toString("utf8").match(/^description: (.+)$/m)?.[1]);
    assert.equal(item.digest, digest);
    for (const path of [route, alias]) assert.deepEqual(await read(path), expected, path);
  }
  await checkCopies(name, expected, digest);
}
if (siteRelease === "prior") {
  console.log("Website still serves the prior workload checklist (1c8d8c0). The GitHub disclosure is absent there.");
}

function githubInstallForSize(pin, size) {
  if (size === pin.size) return pin;
  if (size === pin.withRepoId?.size) return pin.withRepoId;
}

async function checkCopies(name, bytes, digest) {
  const verified = new Set();
  if (copy) assert.equal(digest, "sha256:" + copy.source, "Source changed since the pinned GitHub CLI install");
  for (const target of targets) {
    const { file } = await skillFile(project, clients.get(target), name, target);
    const { size } = await lstat(file);
    const expected = copy && githubInstallForSize(copy, size);
    assert(copy ? expected : size === bytes.length, target + " " + name + " changed size");
    const saved = await readFile(file);
    assert(copy ? hash("sha256", saved) === expected.installed : bytes.equals(saved), target + " " + name + " differs from the reviewed file");
    if (copy) verified.add(expected.installed);
    if (target === "opencode") await checkOpenCodeProject(project, name, file);
    console.log(target, name, "matches");
  }
  if (!github) console.log(name, digest, offline ? "local" : "live");
  for (const value of verified) console.log(name, "GitHub CLI", copy.ref ?? githubRef, "sha256:" + value);
}

// OpenCode V2 resolves skills by path ID. The project's .opencode source
// outranks .agents. Check only these two project trees, never user settings.
async function checkOpenCodeProject(root, name, file) {
  const shared = join(root, ".agents", "skills");
  const incomplete = "OpenCode V2 check incomplete. Review linked or unreadable project skill paths.";
  const conflict = "OpenCode V2 may load another skill. Review project files for ID " + name;
  async function visit(dir, depth) {
    const entries = await readdir(dir, { withFileTypes: true });
    const skill = entries.find(entry => entry.name === "SKILL.md");
    if (skill?.isFile()) {
      // Even a source root can be a skill, hiding every directory below it.
      assert(dir !== shared, "OpenCode V2: .agents/skills/SKILL.md hides " + name);
      if (basename(dir) === name) assert(join(dir, "SKILL.md") === file, conflict);
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".") || ["node_modules", "venv", "__pycache__"].includes(entry.name)) continue;
      assert(!entry.isSymbolicLink(), incomplete);
      if (depth === 0 && entry.isFile()) assert(entry.name !== name + ".md", conflict);
      if (depth < 6 && entry.isDirectory()) await visit(join(dir, entry.name), depth + 1);
    }
  }

  try {
    await visit(shared, 0);
    let native = root;
    for (const part of [".opencode", "skills"]) {
      native = join(native, part);
      const info = await lstat(native).catch(error => {
        if (error.code !== "ENOENT") throw error;
      });
      if (!info) return;
      assert(info.isDirectory(), incomplete);
    }
    await visit(native, 0);
  } catch (error) {
    if (error.code === "ERR_ASSERTION") throw error;
    throw new Error(incomplete);
  }
}

// A matching entry point alone cannot verify the separate checks the agent reads.
async function checkApprovalFiles(dir, source) {
  const entries = await readdir(dir, { withFileTypes: true });
  assert(entries.length === 2 &&
    entries.some(e => e.name === "SKILL.md" && e.isFile()) &&
    entries.some(e => e.name === "references" && e.isDirectory()),
    "Expected the approval guide and its references directory");
  const folder = join(dir, "references");
  const files = await readdir(folder, { withFileTypes: true });
  assert(files.length === 1 && files[0].name === "acceptance.md" && files[0].isFile(),
    "Expected only a regular references/acceptance.md");
  await checkAcceptance(join(folder, "acceptance.md"), source);
}

async function checkAcceptance(checklist, source) {
  const expected = approvalChecks.get(source);
  const stat = await lstat(checklist);
  assert(expected && stat.isFile() && stat.size === expected.size &&
    hash("sha256", await readFile(checklist)) === expected.sha256,
    "The approval checks in references/acceptance.md differ from the reviewed file");
}

async function skillFile(root, folder, name, target, allowArchive = false) {
  let installed = root;
  for (const part of [folder, "skills", name]) {
    installed = join(installed, part);
    assert((await lstat(installed)).isDirectory(), "Expected copied directories for " + target);
  }
  if (name === approval) {
    await checkApprovalFiles(installed, copy?.source ?? approvalSource);
    return { file: join(installed, "SKILL.md"), archive: false };
  }
  const entries = await readdir(installed, { withFileTypes: true });
  const archive = allowArchive && entries.some(e => e.name === "LICENSE" && e.isFile());
  assert(entries.length === (archive ? 2 : 1) && entries.some(e => e.name === "SKILL.md" && e.isFile()),
    target + " " + name + " should contain one regular SKILL.md and only the expected files");
  if (archive) {
    const license = join(installed, "LICENSE");
    assert((await lstat(license)).size === 1147 &&
      hash("sha256", await readFile(license)) === "e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c",
      "The license differs from the reviewed skill archive");
  }
  return { file: join(installed, "SKILL.md"), archive };
}

// A frozen sync can reuse a locally edited SKILL.md. Direct Git copies have
// no package declaration, but still need the reviewed commit and content hash.
async function checkLockedWorker(pin, root, name, client) {
  async function manifest(path) {
    const file = join(root, path);
    const stat = await lstat(file).catch(() => null);
    assert(stat?.isFile() && stat.size < 4 * 1024 * 1024, "Expected a regular " + path + " under 4 MiB");
    const text = await readFile(file, "utf8");
    try { return JSON.parse(text); } catch { assert.fail("Invalid JSON in " + path); }
  }
  const source = "primitivesystemsdev/examples";
  if (synced) {
    const declared = (await manifest("package.json"))?.skills;
    assert(Array.isArray(declared) && declared.some(s => s?.source === source && s.ref === pin.ref &&
      Array.isArray(s.skills) && s.skills.length === 1 && s.skills[0] === name),
    "Expected the pinned worker declaration in package.json");
  }
  const lock = await manifest("skills-lock.json");
  const row = lock?.skills?.[name];
  const direct = row?.installMode === "copy" && !Object.hasOwn(row, "via");
  assert(lock?.version === 2 && (synced ? row?.via === "." : direct) &&
    row.sourceType === "github" && row.source === source && row.ref === pin.ref &&
    row.commit === pin.ref && row.skillPath === "skills/" + name + "/SKILL.md",
  "Expected the pinned worker source in skills-lock.json");

  const { file } = await skillFile(root, clients.get(client), name, synced ? "skills sync" : client);
  assert((await lstat(file)).size <= pin.size, "Worker guide exceeds the reviewed size");
  const bytes = await readFile(file);
  assert(hash("sha256", bytes) === pin.source, synced
    ? "The synced worker guide differs from the reviewed file" : "Python guide differs from the reviewed file");
  // skills 1.12.2 hashes each path, byte length and body. Both guides are single LF files.
  const entry = Buffer.concat([Buffer.from("SKILL.md\0" + bytes.length + "\0"), bytes]);
  assert(hash("sha256", entry) === row.computedHash, "Worker content differs from skills-lock.json");
  if (synced) console.log("Verified the synced worker guide at", file);
  else console.log(client, name, "matches skills-lock.json and commit", pin.ref);
}

async function readSkillReport(label, usage) {
  assert(!process.stdin.isTTY, usage);
  let text = "";
  for await (const chunk of process.stdin.setEncoding("utf8")) {
    text += chunk;
    assert(text.length <= 2_000_000, label + " exceeds the input limit");
  }
  try {
    return JSON.parse(text);
  } catch {
    assert.fail(usage); // Keep other skill names and local paths out of diagnostics.
  }
}

// "skills list" omits filePath. "skills info" reports which copy won,
// including a workspace skills/ entry that outranks .agents/skills/.
async function checkOpenClawWorker(pin) {
  const row = await readSkillReport("OpenClaw", "Pipe openclaw skills info first-node-csv-worker --json into this check");
  assert(row?.name === implementation && !row.error, "OpenClaw did not report first-node-csv-worker");
  assert(row.eligible === true && row.disabled === false && row.blockedByAllowlist === false &&
    row.blockedByAgentFilter === false && row.modelVisible === true,
    "OpenClaw does not confirm this guide is visible to the selected agent. Run openclaw skills check for that agent.");
  const folder = row.source === "openclaw-workspace" ? "." :
    row.source === "agents-skills-project" ? ".agents" : undefined;
  assert(folder, "OpenClaw must report a local workspace or project skill");
  // Compare absolute paths but only open fixed paths beneath the current workspace.
  const dir = resolve(folder, "skills", implementation);
  assert(row.baseDir === dir && row.filePath === join(dir, "SKILL.md"),
    "Check the selected agent, workspace root and local Gateway. OpenClaw reports another location.");
  const { file } = await skillFile(".", folder, implementation, "OpenClaw", true);
  assert((await lstat(file)).size <= pin.size, "Worker guide exceeds the reviewed size");
  const bytes = await readFile(file);
  assert(hash("sha256", bytes) === pin.source,
    "OpenClaw reports a different worker guide in " + folder + "/skills. Review it before using it.");
  const description = bytes.toString("utf8").match(/^description: (.+)$/m)?.[1];
  assert(description && row.description === description,
    "Check the guide and refresh the OpenClaw skill inventory before continuing.");
  if (row.missingFiles != null) {
    // OpenClaw scans inline paths too. This exact guide names a future app file.
    const missing = row.missingFiles;
    assert(pin.ref === guides161 && missing?.count === 1 &&
      missing.first?.target === "./invoice-worker/route.mjs" && missing.first.line === 195,
      "OpenClaw reports missing files. Review the guide before continuing.");
    console.log("OpenClaw reports ./invoice-worker/route.mjs missing on line 195. The invoice example generates it separately.");
  }
  console.log("OpenClaw reports the verified guide as visible at", file);
}

// Check the copy Copilot lists. A GitHub CLI install in .agents can be shadowed by .github.
async function checkCopilotWorker(pin, tagged) {
  const usage = "Pipe copilot skill list --json into this check from the project root";
  const rows = await readSkillReport("Copilot skill list", usage);
  assert(Array.isArray(rows), usage);
  const matches = rows.filter(row => row?.name === implementation);
  assert.equal(matches.length, 1, "Expected exactly one first-node-csv-worker in Copilot's list");
  const [row] = matches;
  assert(row.source === "project", "Copilot must list a project skill");
  assert(row.enabled === true, "Copilot lists the worker guide as disabled or missing its enabled flag");
  assert(typeof row.path === "string" && row.path, "Copilot did not report a skill path");

  // Read only fixed project paths, never a file supplied by stdin.
  const folder = [".github", ".agents"].find(root => {
    const dir = resolve(root, "skills", implementation);
    return resolve(row.path) === dir || resolve(row.path) === join(dir, "SKILL.md");
  });
  assert(folder, "Check which project and skill directory Copilot is using");
  const { file, archive } = await skillFile(".", folder, implementation, "Copilot CLI", folder === ".agents");
  const { size } = await lstat(file);
  const expected = !archive && folder === ".agents" && githubInstallForSize(pin, size);
  assert(expected || size <= pin.size, "Worker guide exceeds the reviewed size");
  const digest = hash("sha256", await readFile(file));
  // A release tag selects the exact automatic install, including GitHub's metadata.
  const installed = expected && digest === expected.installed;
  assert(installed || (!tagged && digest === pin.source),
    "Copilot lists a different worker guide in " + folder + "/skills. Review it before using it.");
  console.log("Copilot CLI lists the enabled, verified guide at", file);
}
