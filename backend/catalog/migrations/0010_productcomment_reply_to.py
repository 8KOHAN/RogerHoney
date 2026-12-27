from django.db import migrations, models
import django.db.models.deletion


def flatten_existing_comment_threads(apps, schema_editor):
    ProductComment = apps.get_model("catalog", "ProductComment")
    comments = list(ProductComment.objects.exclude(parent_id=None).values("id", "parent_id"))
    parent_by_id = {item["id"]: item["parent_id"] for item in ProductComment.objects.values("id", "parent_id")}
    updates = []

    for item in comments:
        original_parent_id = item["parent_id"]
        root_id = original_parent_id
        visited = {item["id"]}

        while root_id is not None and root_id not in visited:
            visited.add(root_id)
            next_parent_id = parent_by_id.get(root_id)
            if next_parent_id is None:
                break
            root_id = next_parent_id

        if root_id is not None:
            updates.append(
                ProductComment(
                    id=item["id"],
                    parent_id=root_id,
                    reply_to_id=original_parent_id,
                )
            )

    if updates:
        ProductComment.objects.bulk_update(updates, ("parent", "reply_to"), batch_size=500)


def restore_parent_links(apps, schema_editor):
    """Restore the previous parent link from each message's reply target."""
    ProductComment = apps.get_model("catalog", "ProductComment")
    for comment in ProductComment.objects.exclude(reply_to_id=None).iterator():
        ProductComment.objects.filter(pk=comment.pk).update(parent_id=comment.reply_to_id)


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0009_seed_default_catalog_languages_if_missing"),
    ]

    operations = [
        migrations.AddField(
            model_name="productcomment",
            name="reply_to",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="reply_references",
                to="catalog.productcomment",
                verbose_name="Відповідь на повідомлення",
            ),
        ),
        migrations.AlterField(
            model_name="productcomment",
            name="parent",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="replies",
                to="catalog.productcomment",
                verbose_name="Гілка коментаря",
            ),
        ),
        migrations.RunPython(flatten_existing_comment_threads, restore_parent_links),
    ]
