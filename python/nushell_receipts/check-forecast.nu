# Compare one reconciled inventory answer with the original shop, without submitting work.
export def main [plan: record]: table -> record {
    const compare = path self compare.mjs
    let rows = $in
    if ($rows | length) != 1 { error make {msg: 'Check one distinct forecast at a time.'} }
    let row = $rows.0
    if $row.job != 'inventory' or $row.projectId != $plan.projectId or (
        $row.versionId != $plan.versionId or $row.key != $plan.key
    ) or ($plan.id? != null and $row.id != $plan.id) {
        error make {msg: 'The receipt does not match the saved forecast request.'}
    }
    if $row.next != 'ready' or $row.status != 'succeeded' or $row.output? == null {
        error make {msg: 'Check next on the original run. Include the output once ready.'}
    }

    # Reopen the original shop after a restart. A reply cannot supply the approved count.
    let expected = ^node $compare $plan.revision $plan.stock | from json --strict
    if ($row.output | describe --detailed | get type) != 'record' or (
        $row.output | values | any {|value| ($value | describe) != 'int'}
    ) or $row.output != $expected.result {
        error make {msg: 'The returned forecast differs from the saved answer. Inspect the original run.'}
    }
    {stock: $expected.input.stock, stockouts: $expected.result.stockouts, matchesSavedResult: true}
}
